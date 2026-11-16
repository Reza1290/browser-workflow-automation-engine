import { Workflow } from '../entities/workflow.entity.js';
import { StepExecutionResult } from '../entities/execution-result.entity.js';
import { IWorkflowSubject } from '../observers/workflow-subject.interface.js';
import { IStepHandlerFactory } from '../factories/step-handler-factory.interface.js';
import { IBrowserSession } from '../browser/browser-session.interface.js';

/**
 * Execution context provided to strategies and step handlers during workflow execution.
 */
export interface IWorkflowContext {
  readonly workflow: Workflow;
  readonly browserSession: IBrowserSession;
  readonly stepHandlerFactory: IStepHandlerFactory;
  readonly eventSubject: IWorkflowSubject;
  readonly variables: Map<string, unknown>;
  readonly extractedArtifacts: Record<string, unknown>;

  recordStepResult(result: StepExecutionResult): void;
  getStepResults(): ReadonlyArray<StepExecutionResult>;
  setVariable(key: string, value: unknown): void;
  getVariable<T = unknown>(key: string): T | undefined;
  storeArtifact(key: string, data: unknown): void;
}
