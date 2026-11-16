import { BaseStepHandler } from './base-step-handler.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';

/**
 * Concrete Step Handler executing URL navigation in the browser.
 */
export class NavigateStepHandler extends BaseStepHandler {
  protected async executeInternal(
    step: WorkflowStep,
    context: IWorkflowContext
  ): Promise<string> {
    let targetUrl = step.inputPayload;
    if (!targetUrl || targetUrl.trim().length === 0) {
      throw new Error(`Navigate step "${step.name}" requires a valid URL in inputPayload.`);
    }

    // Interpolate runtime context variables formatted as {{varName}}
    targetUrl = targetUrl.replace(/\{\{(\w+)\}\}/g, (_, varName) => {
      const val = context.getVariable(varName);
      return val !== undefined ? String(val) : `{{${varName}}}`;
    });

    await context.browserSession.navigate(targetUrl, step.timeoutMilliseconds);
    return targetUrl;
  }
}
