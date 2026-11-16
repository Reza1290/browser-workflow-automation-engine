import { StepType } from '../value-objects/step-type.vo.js';
import { ExecutionStatus } from '../value-objects/execution-status.vo.js';

/**
 * Immutable configuration parameters required to construct a workflow step.
 */
export interface StepDefinitionProperties {
  id: string;
  name: string;
  type: StepType;
  targetSelector?: string;
  inputPayload?: string;
  timeoutMilliseconds?: number;
  options?: Record<string, unknown>;
}

/**
 * Domain entity representing an individual executable step within a workflow.
 */
export class WorkflowStep {
  public readonly id: string;
  public readonly name: string;
  public readonly type: StepType;
  public readonly targetSelector?: string;
  public readonly inputPayload?: string;
  public readonly timeoutMilliseconds: number;
  public readonly options: Record<string, unknown>;

  private status: ExecutionStatus;
  private errorMessage?: string;

  constructor(properties: StepDefinitionProperties) {
    if (!properties.id || properties.id.trim().length === 0) {
      throw new Error('Step id cannot be empty.');
    }
    if (!properties.name || properties.name.trim().length === 0) {
      throw new Error('Step name cannot be empty.');
    }

    this.id = properties.id;
    this.name = properties.name;
    this.type = properties.type;
    this.targetSelector = properties.targetSelector;
    this.inputPayload = properties.inputPayload;
    this.timeoutMilliseconds = properties.timeoutMilliseconds ?? 10000;
    this.options = Object.freeze({ ...(properties.options ?? {}) });
    this.status = ExecutionStatus.PENDING;
  }

  public getStatus(): ExecutionStatus {
    return this.status;
  }

  public getErrorMessage(): string | undefined {
    return this.errorMessage;
  }

  public markInProgress(): void {
    this.status = ExecutionStatus.IN_PROGRESS;
  }

  public markSuccess(): void {
    this.status = ExecutionStatus.SUCCESS;
    this.errorMessage = undefined;
  }

  public markFailure(errorMessage: string): void {
    this.status = ExecutionStatus.FAILURE;
    this.errorMessage = errorMessage;
  }

  public markSkipped(): void {
    this.status = ExecutionStatus.SKIPPED;
  }
}
