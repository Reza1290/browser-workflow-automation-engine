import { IWorkflowObserver } from '../../domain/observers/workflow-observer.interface.js';
import { IWorkflowEvent } from '../../domain/events/workflow-event.interface.js';
import { WorkflowEventType } from '../../domain/events/workflow-event-type.enum.js';
import { IsoTimestamp } from '../../domain/value-objects/iso-timestamp.vo.js';

export interface PerformanceMetricsReport {
  workflowId: string;
  generatedAt: string;
  totalStepsExecuted: number;
  successfulSteps: number;
  failedSteps: number;
  skippedSteps: number;
  retriedSteps: number;
  averageStepDurationMs: number;
  minStepDurationMs: number;
  maxStepDurationMs: number;
  totalDurationMs: number;
  memoryUsageBytes: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
    external: number;
  };
}

/**
 * Concrete Observer that collects execution performance metrics across workflow lifecycle events.
 */
export class MetricsCollectorObserver implements IWorkflowObserver {
  private readonly observerName: string;
  private workflowId: string = '';
  private stepDurations: number[] = [];
  private successfulCount: number = 0;
  private failedCount: number = 0;
  private skippedCount: number = 0;
  private retriedCount: number = 0;
  private startedAtEpochMs: number = 0;
  private completedAtEpochMs: number = 0;

  constructor(observerName: string = 'MetricsCollectorObserver') {
    this.observerName = observerName;
  }

  public getName(): string {
    return this.observerName;
  }

  public update(event: IWorkflowEvent): void {
    if (!this.workflowId) {
      this.workflowId = event.workflowId;
    }

    const payload = event.payload as Record<string, unknown> | undefined;

    switch (event.eventType) {
      case WorkflowEventType.WORKFLOW_STARTED:
        this.startedAtEpochMs = event.timestamp.toEpochMilliseconds();
        break;

      case WorkflowEventType.WORKFLOW_COMPLETED:
      case WorkflowEventType.WORKFLOW_FAILED:
        this.completedAtEpochMs = event.timestamp.toEpochMilliseconds();
        break;

      case WorkflowEventType.STEP_COMPLETED:
        this.successfulCount += 1;
        if (typeof payload?.durationMs === 'number') {
          this.stepDurations.push(payload.durationMs);
        }
        break;

      case WorkflowEventType.STEP_FAILED:
        this.failedCount += 1;
        if (typeof payload?.durationMs === 'number') {
          this.stepDurations.push(payload.durationMs);
        }
        break;

      case WorkflowEventType.STEP_SKIPPED:
        this.skippedCount += 1;
        break;

      case WorkflowEventType.STEP_RETRIED:
        this.retriedCount += 1;
        break;

      default:
        break;
    }
  }

  /**
   * Generates a comprehensive performance metrics report.
   *
   * @returns Structured metrics report with ISO 8601 timestamp.
   */
  public generateReport(): PerformanceMetricsReport {
    const memory = process.memoryUsage();
    const totalSteps = this.successfulCount + this.failedCount;
    const totalDuration = this.completedAtEpochMs > 0 && this.startedAtEpochMs > 0
      ? this.completedAtEpochMs - this.startedAtEpochMs
      : this.stepDurations.reduce((acc, curr) => acc + curr, 0);

    const averageDuration = this.stepDurations.length > 0
      ? this.stepDurations.reduce((acc, curr) => acc + curr, 0) / this.stepDurations.length
      : 0;

    const minDuration = this.stepDurations.length > 0 ? Math.min(...this.stepDurations) : 0;
    const maxDuration = this.stepDurations.length > 0 ? Math.max(...this.stepDurations) : 0;

    return {
      workflowId: this.workflowId,
      generatedAt: IsoTimestamp.now().toString(),
      totalStepsExecuted: totalSteps,
      successfulSteps: this.successfulCount,
      failedSteps: this.failedCount,
      skippedSteps: this.skippedCount,
      retriedSteps: this.retriedCount,
      averageStepDurationMs: Math.round(averageDuration * 100) / 100,
      minStepDurationMs: minDuration,
      maxStepDurationMs: maxDuration,
      totalDurationMs: totalDuration,
      memoryUsageBytes: {
        rss: memory.rss,
        heapTotal: memory.heapTotal,
        heapUsed: memory.heapUsed,
        external: memory.external
      }
    };
  }
}
