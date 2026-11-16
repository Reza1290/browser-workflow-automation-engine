import { StepType } from '../value-objects/step-type.vo.js';
import { WorkflowStep } from '../entities/step.entity.js';
import { StepExecutionResult } from '../entities/execution-result.entity.js';
import { IWorkflowContext } from '../context/workflow-context.interface.js';

/**
 * Handler interface implemented by all step action executors.
 */
export interface IStepHandler {
  execute(step: WorkflowStep, context: IWorkflowContext): Promise<StepExecutionResult>;
}

/**
 * Factory Method interface for instantiating step handlers according to step type.
 */
export interface IStepHandlerFactory {
  createHandler(stepType: StepType): IStepHandler;
}
