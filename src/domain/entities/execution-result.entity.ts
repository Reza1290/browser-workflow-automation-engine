import { ExecutionStatus } from '../value-objects/execution-status.vo.js';
import { IsoTimestamp } from '../value-objects/iso-timestamp.vo.js';

/**
 * Immutable value representation of the outcome of a single step execution.
 */
export interface StepExecutionResult {
  stepId: string;
  stepName: string;
  status: ExecutionStatus;
  startedAt: IsoTimestamp;
  completedAt: IsoTimestamp;
  durationMilliseconds: number;
  extractedData?: unknown;
  errorMessage?: string;
  screenshotPath?: string;
}

/**
 * Encapsulates the overall result of an entire workflow execution.
 */
export interface WorkflowExecutionResult {
  workflowId: string;
  workflowName: string;
  status: ExecutionStatus;
  startedAt: IsoTimestamp;
  completedAt: IsoTimestamp;
  totalDurationMilliseconds: number;
  totalSteps: number;
  successfulSteps: number;
  failedSteps: number;
  skippedSteps: number;
  stepResults: StepExecutionResult[];
  extractedArtifacts: Record<string, unknown>;
  errorMessage?: string;
}
