import { WorkflowStep, StepDefinitionProperties } from './step.entity.js';
import { ExecutionStatus } from '../value-objects/execution-status.vo.js';

/**
 * Configuration options governing the browser and workflow execution lifecycle.
 */
export interface WorkflowConfiguration {
  browserType?: 'chromium' | 'firefox' | 'webkit';
  headless?: boolean;
  viewportWidth?: number;
  viewportHeight?: number;
  slowMoMilliseconds?: number;
  strategy?: 'fail-fast' | 'retry-with-backoff' | 'dry-run';
  maxRetries?: number;
  backoffFactor?: number;
  baseDelayMilliseconds?: number;
  captureScreenshots?: boolean;
  screenshotDirectory?: string;
}

/**
 * Raw JSON specification schema for deserializing workflows from external files.
 */
export interface WorkflowSpecificationSchema {
  id: string;
  name: string;
  description?: string;
  version?: string;
  configuration?: WorkflowConfiguration;
  steps: StepDefinitionProperties[];
}

/**
 * Domain Aggregate Root representing an executable automation workflow.
 */
export class Workflow {
  public readonly id: string;
  public readonly name: string;
  public readonly description: string;
  public readonly version: string;
  public readonly configuration: Required<WorkflowConfiguration>;
  private readonly steps: WorkflowStep[];
  private status: ExecutionStatus;

  constructor(specification: WorkflowSpecificationSchema) {
    if (!specification.id || specification.id.trim().length === 0) {
      throw new Error('Workflow id cannot be empty.');
    }
    if (!specification.name || specification.name.trim().length === 0) {
      throw new Error('Workflow name cannot be empty.');
    }
    if (!specification.steps || specification.steps.length === 0) {
      throw new Error('Workflow must contain at least one step.');
    }

    this.id = specification.id;
    this.name = specification.name;
    this.description = specification.description ?? '';
    this.version = specification.version ?? '1.0.0';
    this.status = ExecutionStatus.PENDING;

    this.configuration = {
      browserType: specification.configuration?.browserType ?? 'chromium',
      headless: specification.configuration?.headless ?? true,
      viewportWidth: specification.configuration?.viewportWidth ?? 1280,
      viewportHeight: specification.configuration?.viewportHeight ?? 720,
      slowMoMilliseconds: specification.configuration?.slowMoMilliseconds ?? 0,
      strategy: specification.configuration?.strategy ?? 'fail-fast',
      maxRetries: specification.configuration?.maxRetries ?? 3,
      backoffFactor: specification.configuration?.backoffFactor ?? 2,
      baseDelayMilliseconds: specification.configuration?.baseDelayMilliseconds ?? 500,
      captureScreenshots: specification.configuration?.captureScreenshots ?? true,
      screenshotDirectory: specification.configuration?.screenshotDirectory ?? './screenshots'
    };

    this.steps = specification.steps.map((stepDef) => new WorkflowStep(stepDef));
  }

  public getSteps(): ReadonlyArray<WorkflowStep> {
    return this.steps;
  }

  public getStatus(): ExecutionStatus {
    return this.status;
  }

  public markInProgress(): void {
    this.status = ExecutionStatus.IN_PROGRESS;
  }

  public markSuccess(): void {
    this.status = ExecutionStatus.SUCCESS;
  }

  public markFailure(): void {
    this.status = ExecutionStatus.FAILURE;
  }
}
