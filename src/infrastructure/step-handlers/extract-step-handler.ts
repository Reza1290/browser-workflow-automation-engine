import { BaseStepHandler } from './base-step-handler.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';

/**
 * Concrete Step Handler extracting text content or attributes from web elements into workflow context.
 */
export class ExtractStepHandler extends BaseStepHandler {
  protected async executeInternal(
    step: WorkflowStep,
    context: IWorkflowContext
  ): Promise<string | null> {
    const selector = step.targetSelector;
    if (!selector || selector.trim().length === 0) {
      throw new Error(`Extract step "${step.name}" requires targetSelector.`);
    }

    const attributeName = typeof step.options.attributeName === 'string' ? step.options.attributeName : undefined;
    const variableName = typeof step.options.variableName === 'string' ? step.options.variableName : step.id;

    let extractedValue: string | null = null;
    if (attributeName) {
      extractedValue = await context.browserSession.extractAttribute(selector, attributeName, step.timeoutMilliseconds);
    } else {
      extractedValue = await context.browserSession.extractText(selector, step.timeoutMilliseconds);
    }

    context.setVariable(variableName, extractedValue);
    context.storeArtifact(variableName, extractedValue);

    return extractedValue;
  }
}
