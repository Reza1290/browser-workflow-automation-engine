import { IStepHandlerFactory, IStepHandler } from '../../../domain/factories/step-handler-factory.interface.js';
import { StepType } from '../../../domain/value-objects/step-type.vo.js';
import { NavigateStepHandler } from '../../step-handlers/navigate-step-handler.js';
import { ClickStepHandler } from '../../step-handlers/click-step-handler.js';
import { TypeStepHandler } from '../../step-handlers/type-step-handler.js';
import { ExtractStepHandler } from '../../step-handlers/extract-step-handler.js';
import { WaitStepHandler } from '../../step-handlers/wait-step-handler.js';
import { ScreenshotStepHandler } from '../../step-handlers/screenshot-step-handler.js';
import { AssertStepHandler } from '../../step-handlers/assert-step-handler.js';
import { EvaluateStepHandler } from '../../step-handlers/evaluate-step-handler.js';

/**
 * Concrete Creator in the Factory Method Pattern.
 * Instantiates the appropriate step handler according to the StepType enum.
 * Supports custom handler registration for open-source extensibility.
 */
export class StandardStepHandlerFactory implements IStepHandlerFactory {
  private readonly customHandlers: Map<string, () => IStepHandler> = new Map();

  /**
   * Factory Method creating concrete IStepHandler instances.
   *
   * @param stepType - Action type required by the workflow step.
   * @returns Configured IStepHandler instance.
   * @throws Error if no handler matches the given stepType.
   */
  public createHandler(stepType: StepType): IStepHandler {
    const customCreator = this.customHandlers.get(stepType);
    if (customCreator) {
      return customCreator();
    }

    switch (stepType) {
      case StepType.NAVIGATE:
        return new NavigateStepHandler();
      case StepType.CLICK:
        return new ClickStepHandler();
      case StepType.TYPE:
        return new TypeStepHandler();
      case StepType.EXTRACT:
        return new ExtractStepHandler();
      case StepType.WAIT:
        return new WaitStepHandler();
      case StepType.SCREENSHOT:
        return new ScreenshotStepHandler();
      case StepType.ASSERT_TEXT:
        return new AssertStepHandler();
      case StepType.EVALUATE_SCRIPT:
        return new EvaluateStepHandler();
      default:
        throw new Error(`Unsupported step type: "${stepType}" in StandardStepHandlerFactory.`);
    }
  }

  /**
   * Registers a third-party custom step handler factory for open-source extension.
   *
   * @param customType - Custom step type string identifier.
   * @param handlerCreator - Instantiation delegate returning an IStepHandler.
   */
  public registerCustomHandler(customType: string, handlerCreator: () => IStepHandler): void {
    this.customHandlers.set(customType, handlerCreator);
  }
}
