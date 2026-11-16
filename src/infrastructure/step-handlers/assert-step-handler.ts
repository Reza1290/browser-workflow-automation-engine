import { BaseStepHandler } from './base-step-handler.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';

/**
 * Concrete Step Handler verifying assertions against element text contents.
 */
export class AssertStepHandler extends BaseStepHandler {
  protected async executeInternal(
    step: WorkflowStep,
    context: IWorkflowContext
  ): Promise<boolean> {
    const selector = step.targetSelector;
    if (!selector) {
      throw new Error(`Assert step "${step.name}" requires targetSelector.`);
    }

    let expectedText = step.inputPayload ?? '';
    expectedText = expectedText.replace(/\{\{(\w+)\}\}/g, (_, varName) => {
      const val = context.getVariable(varName);
      return val !== undefined ? String(val) : `{{${varName}}}`;
    });

    const actualText = await context.browserSession.extractText(selector, step.timeoutMilliseconds);
    const exactMatch = step.options.exactMatch === true;

    const matches = exactMatch
      ? actualText.trim() === expectedText.trim()
      : actualText.toLowerCase().includes(expectedText.toLowerCase());

    if (!matches) {
      throw new Error(
        `Assertion failed for step "${step.name}". Expected text: "${expectedText}", Actual text: "${actualText}" (exactMatch: ${exactMatch})`
      );
    }

    return true;
  }
}
