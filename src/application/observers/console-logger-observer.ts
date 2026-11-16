import { IWorkflowObserver } from '../../domain/observers/workflow-observer.interface.js';
import { IWorkflowEvent } from '../../domain/events/workflow-event.interface.js';
import { WorkflowEventType } from '../../domain/events/workflow-event-type.enum.js';

/**
 * Concrete Observer that outputs structured, human-readable lifecycle events to stdout.
 * Formats timestamps strictly according to ISO 8601.
 */
export class ConsoleLoggerObserver implements IWorkflowObserver {
  private readonly observerName: string;

  constructor(observerName: string = 'ConsoleLoggerObserver') {
    this.observerName = observerName;
  }

  public getName(): string {
    return this.observerName;
  }

  public update(event: IWorkflowEvent): void {
    const timestamp = event.timestamp.toString();
    const eventType = event.eventType;
    const workflowId = event.workflowId;
    const stepId = event.stepId ? ` [step: ${event.stepId}]` : '';

    let detailMessage = '';
    const payload = event.payload as Record<string, unknown> | undefined;

    switch (eventType) {
      case WorkflowEventType.WORKFLOW_STARTED:
        detailMessage = `Workflow "${payload?.name ?? workflowId}" initialized. Total steps: ${payload?.totalSteps ?? 0}`;
        break;
      case WorkflowEventType.WORKFLOW_COMPLETED:
        detailMessage = `Workflow "${workflowId}" completed successfully. Duration: ${payload?.durationMs ?? 0} ms`;
        break;
      case WorkflowEventType.WORKFLOW_FAILED:
        detailMessage = `Workflow "${workflowId}" failed. Reason: ${payload?.errorMessage ?? 'Unknown error'}`;
        break;
      case WorkflowEventType.STEP_STARTED:
        detailMessage = `Step "${payload?.name ?? stepId}" started (Type: ${payload?.type ?? 'UNKNOWN'})`;
        break;
      case WorkflowEventType.STEP_COMPLETED:
        detailMessage = `Step "${payload?.name ?? stepId}" completed in ${payload?.durationMs ?? 0} ms`;
        break;
      case WorkflowEventType.STEP_FAILED:
        detailMessage = `Step "${payload?.name ?? stepId}" failed after ${payload?.durationMs ?? 0} ms. Reason: ${payload?.errorMessage ?? 'Unknown error'}`;
        break;
      case WorkflowEventType.STEP_SKIPPED:
        detailMessage = `Step "${payload?.name ?? stepId}" skipped`;
        break;
      case WorkflowEventType.STEP_RETRIED:
        detailMessage = `Step "${payload?.name ?? stepId}" failed. Retrying attempt ${payload?.attempt} / ${payload?.maxRetries} after ${payload?.backoffMs} ms`;
        break;
      default:
        detailMessage = JSON.stringify(event.payload);
        break;
    }

    process.stdout.write(`[${timestamp}] [${eventType}] [${workflowId}]${stepId} ${detailMessage}\n`);
  }
}
