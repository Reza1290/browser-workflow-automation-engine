import { Workflow } from '../../domain/entities/workflow.entity.js';
import { WorkflowExecutionResult } from '../../domain/entities/execution-result.entity.js';
import { ExecutionStatus } from '../../domain/value-objects/execution-status.vo.js';
import { IsoTimestamp } from '../../domain/value-objects/iso-timestamp.vo.js';
import { WorkflowEventType } from '../../domain/events/workflow-event-type.enum.js';
import { IWorkflowObserver } from '../../domain/observers/workflow-observer.interface.js';
import { IBrowserFactory } from '../../domain/factories/browser-factory.interface.js';
import { IStepHandlerFactory } from '../../domain/factories/step-handler-factory.interface.js';
import { WorkflowEventBroadcaster } from '../observers/workflow-event-broadcaster.js';
import { ConsoleLoggerObserver } from '../observers/console-logger-observer.js';
import { MetricsCollectorObserver, PerformanceMetricsReport } from '../observers/metrics-collector-observer.js';
import { JsonReporterObserver } from '../observers/json-reporter-observer.js';
import { ArtifactScreenshotObserver } from '../observers/artifact-screenshot-observer.js';
import { DefaultWorkflowContext } from '../context/default-workflow-context.js';
import { StrategyRegistry } from '../strategies/strategy-registry.js';
import { IBrowserSession } from '../../domain/browser/browser-session.interface.js';
import { randomUUID } from 'crypto';

export interface WorkflowEngineOptions {
  browserFactory: IBrowserFactory;
  stepHandlerFactory: IStepHandlerFactory;
  strategyRegistry?: StrategyRegistry;
  customObservers?: IWorkflowObserver[];
  enableConsoleLog?: boolean;
  jsonReportPath?: string;
}

/**
 * Main application orchestrator for executing browser automation workflows.
 * Coordinates the Strategy, Factory Method, and Observer patterns according to Clean Architecture.
 */
export class WorkflowEngine {
  private readonly browserFactory: IBrowserFactory;
  private readonly stepHandlerFactory: IStepHandlerFactory;
  private readonly strategyRegistry: StrategyRegistry;
  private readonly customObservers: IWorkflowObserver[];
  private readonly enableConsoleLog: boolean;
  private readonly jsonReportPath?: string;
  private lastMetricsReport?: PerformanceMetricsReport;

  constructor(options: WorkflowEngineOptions) {
    this.browserFactory = options.browserFactory;
    this.stepHandlerFactory = options.stepHandlerFactory;
    this.strategyRegistry = options.strategyRegistry ?? new StrategyRegistry();
    this.customObservers = options.customObservers ?? [];
    this.enableConsoleLog = options.enableConsoleLog ?? true;
    this.jsonReportPath = options.jsonReportPath;
  }

  /**
   * Executes the specified workflow.
   *
   * @param workflow - The validated domain workflow aggregate.
   * @returns Comprehensive execution outcome including step logs and metrics.
   */
  public async executeWorkflow(workflow: Workflow): Promise<WorkflowExecutionResult> {
    const eventBroadcaster = new WorkflowEventBroadcaster();
    const metricsObserver = new MetricsCollectorObserver();
    eventBroadcaster.attach(metricsObserver);

    if (this.enableConsoleLog) {
      eventBroadcaster.attach(new ConsoleLoggerObserver());
    }

    if (this.jsonReportPath) {
      eventBroadcaster.attach(new JsonReporterObserver(this.jsonReportPath));
    }

    for (const observer of this.customObservers) {
      eventBroadcaster.attach(observer);
    }

    let browserSession: IBrowserSession | undefined;
    const startTime = IsoTimestamp.now();

    try {
      workflow.markInProgress();

      await eventBroadcaster.notify({
        eventId: randomUUID(),
        eventType: WorkflowEventType.WORKFLOW_STARTED,
        workflowId: workflow.id,
        timestamp: startTime,
        payload: {
          name: workflow.name,
          totalSteps: workflow.getSteps().length,
          strategy: workflow.configuration.strategy,
          browser: workflow.configuration.browserType,
          headless: workflow.configuration.headless
        }
      });

      // Browser instantiation using the Browser Factory Method
      browserSession = await this.browserFactory.createBrowserSession({
        headless: workflow.configuration.headless,
        viewportWidth: workflow.configuration.viewportWidth,
        viewportHeight: workflow.configuration.viewportHeight,
        slowMoMilliseconds: workflow.configuration.slowMoMilliseconds
      });

      if (workflow.configuration.captureScreenshots) {
        eventBroadcaster.attach(
          new ArtifactScreenshotObserver(browserSession, workflow.configuration.screenshotDirectory)
        );
      }

      const executionContext = new DefaultWorkflowContext({
        workflow,
        browserSession,
        stepHandlerFactory: this.stepHandlerFactory,
        eventSubject: eventBroadcaster
      });

      // Strategy selection and execution
      const strategy = this.strategyRegistry.resolveStrategy(workflow.configuration.strategy);
      const executionResult = await strategy.execute(executionContext, workflow.getSteps());

      if (executionResult.status === ExecutionStatus.SUCCESS) {
        workflow.markSuccess();
        await eventBroadcaster.notify({
          eventId: randomUUID(),
          eventType: WorkflowEventType.WORKFLOW_COMPLETED,
          workflowId: workflow.id,
          timestamp: executionResult.completedAt,
          payload: {
            durationMs: executionResult.totalDurationMilliseconds,
            successfulSteps: executionResult.successfulSteps,
            totalSteps: executionResult.totalSteps
          }
        });
      } else {
        workflow.markFailure();
        await eventBroadcaster.notify({
          eventId: randomUUID(),
          eventType: WorkflowEventType.WORKFLOW_FAILED,
          workflowId: workflow.id,
          timestamp: executionResult.completedAt,
          payload: {
            durationMs: executionResult.totalDurationMilliseconds,
            errorMessage: executionResult.errorMessage
          }
        });
      }

      this.lastMetricsReport = metricsObserver.generateReport();
      return executionResult;
    } catch (unhandledError: unknown) {
      const errorMessage = unhandledError instanceof Error ? unhandledError.message : String(unhandledError);
      const failedTime = IsoTimestamp.now();
      workflow.markFailure();

      await eventBroadcaster.notify({
        eventId: randomUUID(),
        eventType: WorkflowEventType.WORKFLOW_FAILED,
        workflowId: workflow.id,
        timestamp: failedTime,
        payload: { errorMessage }
      });

      this.lastMetricsReport = metricsObserver.generateReport();

      return {
        workflowId: workflow.id,
        workflowName: workflow.name,
        status: ExecutionStatus.FAILURE,
        startedAt: startTime,
        completedAt: failedTime,
        totalDurationMilliseconds: failedTime.toEpochMilliseconds() - startTime.toEpochMilliseconds(),
        totalSteps: workflow.getSteps().length,
        successfulSteps: 0,
        failedSteps: 1,
        skippedSteps: workflow.getSteps().length - 1,
        stepResults: [],
        extractedArtifacts: {},
        errorMessage
      };
    } finally {
      if (browserSession) {
        await browserSession.close();
      }
    }
  }

  /**
   * Retrieves the performance metrics generated during the most recent execution run.
   *
   * @returns Telemetry metrics report.
   */
  public getLastMetricsReport(): PerformanceMetricsReport | undefined {
    return this.lastMetricsReport;
  }
}
