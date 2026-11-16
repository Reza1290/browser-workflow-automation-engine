import { BaseStepHandler } from './base-step-handler.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';

/**
 * Concrete Step Handler triggering click interactions on specified DOM selectors.
 */
export class ClickStepHandler extends BaseStepHandler {
  protected async executeInternal(
    step: WorkflowStep,
    context: IWorkflowContext
  ): Promise<string> {
    const selector = step.targetSelector;
    if (!selector || selector.trim().length === 0) {
      throw new Error(`Click step "${step.name}" requires targetSelector.`);
    }

    await context.browserSession.click(selector, step.timeoutMilliseconds);
    return selector;
  }
}
