import { WorkflowEventType } from './workflow-event-type.enum.js';
import { IsoTimestamp } from '../value-objects/iso-timestamp.vo.js';

/**
 * Standard enterprise domain event contract for workflow telemetry and observability.
 */
export interface IWorkflowEvent<TPayload = unknown> {
  readonly eventId: string;
  readonly eventType: WorkflowEventType;
  readonly workflowId: string;
  readonly stepId?: string;
  readonly timestamp: IsoTimestamp;
  readonly payload: TPayload;
}
