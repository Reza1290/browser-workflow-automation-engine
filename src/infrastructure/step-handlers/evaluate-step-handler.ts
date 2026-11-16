import { BaseStepHandler } from './base-step-handler.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';

/**
 * Concrete Step Handler evaluating JavaScript statements inside the browser context.
 */
export class EvaluateStepHandler extends BaseStepHandler {
  protected async executeInternal(
    step: WorkflowStep,
    context: IWorkflowContext
  ): Promise<unknown> {
    const script = step.inputPayload;
    if (!script || script.trim().length === 0) {
      throw new Error(`Evaluate step "${step.name}" requires script string in inputPayload.`);
    }

    const evaluationResult = await context.browserSession.evaluateScript(script);
    const variableName = typeof step.options.variableName === 'string' ? step.options.variableName : step.id;

    context.setVariable(variableName, evaluationResult);
    context.storeArtifact(variableName, evaluationResult);

    return evaluationResult;
  }
}
