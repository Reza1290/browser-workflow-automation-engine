import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';
import { Workflow } from '../../domain/entities/workflow.entity.js';
import { StepExecutionResult } from '../../domain/entities/execution-result.entity.js';
import { IWorkflowSubject } from '../../domain/observers/workflow-subject.interface.js';
import { IStepHandlerFactory } from '../../domain/factories/step-handler-factory.interface.js';
import { IBrowserSession } from '../../domain/browser/browser-session.interface.js';

/**
 * Default implementation of the IWorkflowContext port.
 * Maintains runtime state, extracted variables, and event dispatch references.
 */
export class DefaultWorkflowContext implements IWorkflowContext {
  public readonly workflow: Workflow;
  public readonly browserSession: IBrowserSession;
  public readonly stepHandlerFactory: IStepHandlerFactory;
  public readonly eventSubject: IWorkflowSubject;
  public readonly variables: Map<string, unknown>;
  public readonly extractedArtifacts: Record<string, unknown>;

  private readonly stepResults: StepExecutionResult[] = [];

  constructor(parameters: {
    workflow: Workflow;
    browserSession: IBrowserSession;
    stepHandlerFactory: IStepHandlerFactory;
    eventSubject: IWorkflowSubject;
    initialVariables?: Record<string, unknown>;
  }) {
    this.workflow = parameters.workflow;
    this.browserSession = parameters.browserSession;
    this.stepHandlerFactory = parameters.stepHandlerFactory;
    this.eventSubject = parameters.eventSubject;
    this.variables = new Map<string, unknown>(Object.entries(parameters.initialVariables ?? {}));
    this.extractedArtifacts = {};
  }

  public recordStepResult(result: StepExecutionResult): void {
    this.stepResults.push(result);
  }

  public getStepResults(): ReadonlyArray<StepExecutionResult> {
    return [...this.stepResults];
  }

  public setVariable(key: string, value: unknown): void {
    this.variables.set(key, value);
  }

  public getVariable<T = unknown>(key: string): T | undefined {
    return this.variables.get(key) as T | undefined;
  }

  public storeArtifact(key: string, data: unknown): void {
    this.extractedArtifacts[key] = data;
  }
}
