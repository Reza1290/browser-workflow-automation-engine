import { BaseStepHandler } from './base-step-handler.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';

/**
 * Concrete Step Handler pausing execution for a duration or waiting for element readiness.
 */
export class WaitStepHandler extends BaseStepHandler {
  protected async executeInternal(
    step: WorkflowStep,
    context: IWorkflowContext
  ): Promise<number | string> {
    if (step.targetSelector) {
      await context.browserSession.waitForSelector(step.targetSelector, step.timeoutMilliseconds);
      return step.targetSelector;
    }

    const durationMs = typeof step.options.durationMs === 'number'
      ? step.options.durationMs
      : parseInt(step.inputPayload ?? '1000', 10);

    const safeDuration = Number.isNaN(durationMs) ? 1000 : durationMs;
    await context.browserSession.waitForTimeout(safeDuration);
    return safeDuration;
  }
}
