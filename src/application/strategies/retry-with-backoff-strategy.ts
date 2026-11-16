import { IWorkflowExecutionStrategy } from '../../domain/strategies/workflow-execution-strategy.interface.js';
import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { WorkflowExecutionResult, StepExecutionResult } from '../../domain/entities/execution-result.entity.js';
import { ExecutionStatus } from '../../domain/value-objects/execution-status.vo.js';
import { IsoTimestamp } from '../../domain/value-objects/iso-timestamp.vo.js';
import { WorkflowEventType } from '../../domain/events/workflow-event-type.enum.js';
import { randomUUID } from 'crypto';

/**
 * Concrete Strategy implementing the Retry with Exponential Backoff algorithm.
 * Automatically retries failed steps up to configured limits before marking execution as failed.
 */
export class RetryWithBackoffExecutionStrategy implements IWorkflowExecutionStrategy {
  private readonly maxRetries: number;
  private readonly backoffFactor: number;
  private readonly baseDelayMilliseconds: number;

  constructor(options?: {
    maxRetries?: number;
    backoffFactor?: number;
    baseDelayMilliseconds?: number;
  }) {
    this.maxRetries = options?.maxRetries ?? 3;
    this.backoffFactor = options?.backoffFactor ?? 2;
    this.baseDelayMilliseconds = options?.baseDelayMilliseconds ?? 500;
  }

  public getName(): string {
    return 'retry-with-backoff';
  }

  public async execute(
    context: IWorkflowContext,
    steps: ReadonlyArray<WorkflowStep>
  ): Promise<WorkflowExecutionResult> {
    const startedAt = IsoTimestamp.now();
    let hasFailed = false;
    let failureErrorMessage: string | undefined;

    for (let index = 0; index < steps.length; index++) {
      const step = steps[index]!;

      if (hasFailed) {
        step.markSkipped();
        const skippedTimestamp = IsoTimestamp.now();
        context.recordStepResult({
          stepId: step.id,
          stepName: step.name,
          status: ExecutionStatus.SKIPPED,
          startedAt: skippedTimestamp,
          completedAt: skippedTimestamp,
          durationMilliseconds: 0
        });

        await context.eventSubject.notify({
          eventId: randomUUID(),
          eventType: WorkflowEventType.STEP_SKIPPED,
          workflowId: context.workflow.id,
          stepId: step.id,
          timestamp: skippedTimestamp,
          payload: { name: step.name, reason: 'Previous step failed permanently' }
        });
        continue;
      }

      const handler = context.stepHandlerFactory.createHandler(step.type);
      let attempt = 0;
      let stepResult: StepExecutionResult | undefined;

      while (attempt <= this.maxRetries) {
        stepResult = await handler.execute(step, context);

        if (stepResult.status === ExecutionStatus.SUCCESS) {
          break;
        }

        attempt += 1;
        if (attempt <= this.maxRetries) {
          const backoffDelay = this.baseDelayMilliseconds * Math.pow(this.backoffFactor, attempt - 1);
          await context.eventSubject.notify({
            eventId: randomUUID(),
            eventType: WorkflowEventType.STEP_RETRIED,
            workflowId: context.workflow.id,
            stepId: step.id,
            timestamp: IsoTimestamp.now(),
            payload: {
              name: step.name,
              attempt,
              maxRetries: this.maxRetries,
              backoffMs: backoffDelay,
              errorMessage: stepResult.errorMessage
            }
          });

          await new Promise((resolve) => setTimeout(resolve, backoffDelay));
        }
      }

      if (stepResult) {
        context.recordStepResult(stepResult);
        if (stepResult.status === ExecutionStatus.FAILURE) {
          hasFailed = true;
          failureErrorMessage = stepResult.errorMessage;
        }
      }
    }

    const completedAt = IsoTimestamp.now();
    const totalDurationMilliseconds = completedAt.toEpochMilliseconds() - startedAt.toEpochMilliseconds();
    const recordedResults = context.getStepResults();

    const successfulSteps = recordedResults.filter((r) => r.status === ExecutionStatus.SUCCESS).length;
    const failedSteps = recordedResults.filter((r) => r.status === ExecutionStatus.FAILURE).length;
    const skippedSteps = recordedResults.filter((r) => r.status === ExecutionStatus.SKIPPED).length;

    return {
      workflowId: context.workflow.id,
      workflowName: context.workflow.name,
      status: hasFailed ? ExecutionStatus.FAILURE : ExecutionStatus.SUCCESS,
      startedAt,
      completedAt,
      totalDurationMilliseconds,
      totalSteps: steps.length,
      successfulSteps,
      failedSteps,
      skippedSteps,
      stepResults: [...recordedResults],
      extractedArtifacts: { ...context.extractedArtifacts },
      errorMessage: failureErrorMessage
    };
  }
}
