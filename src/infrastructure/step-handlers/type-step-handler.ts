import { BaseStepHandler } from './base-step-handler.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';

/**
 * Concrete Step Handler filling form input fields with specified text.
 */
export class TypeStepHandler extends BaseStepHandler {
  protected async executeInternal(
    step: WorkflowStep,
    context: IWorkflowContext
  ): Promise<string> {
    const selector = step.targetSelector;
    if (!selector || selector.trim().length === 0) {
      throw new Error(`Type step "${step.name}" requires targetSelector.`);
    }

    let textToType = step.inputPayload ?? '';
    // Variable substitution
    textToType = textToType.replace(/\{\{(\w+)\}\}/g, (_, varName) => {
      const val = context.getVariable(varName);
      return val !== undefined ? String(val) : `{{${varName}}}`;
    });

    await context.browserSession.type(selector, textToType, step.timeoutMilliseconds);
    return textToType;
  }
}
