import { IWorkflowContext } from '../context/workflow-context.interface.js';
import { WorkflowStep } from '../entities/step.entity.js';
import { WorkflowExecutionResult } from '../entities/execution-result.entity.js';

/**
 * Strategy interface in the Strategy Design Pattern.
 * Defines the swappable algorithm contract for orchestrating and executing workflow steps.
 */
export interface IWorkflowExecutionStrategy {
  /**
   * Unique identifier name for the execution strategy algorithm.
   */
  getName(): string;

  /**
   * Executes a collection of workflow steps according to the strategy's specific algorithm.
   *
   * @param context - The execution context encapsulating session, events, and variables.
   * @param steps - The ordered collection of steps to execute.
   * @returns The consolidated execution result.
   */
  execute(
    context: IWorkflowContext,
    steps: ReadonlyArray<WorkflowStep>
  ): Promise<WorkflowExecutionResult>;
}
