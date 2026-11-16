import { BaseStepHandler } from './base-step-handler.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Concrete Step Handler capturing explicit screenshots of the page state.
 */
export class ScreenshotStepHandler extends BaseStepHandler {
  protected async executeInternal(
    step: WorkflowStep,
    context: IWorkflowContext
  ): Promise<string> {
    const rawPath = step.inputPayload ?? (step.options.outputPath as string | undefined) ?? `./screenshots/${step.id}.png`;
    const resolvedPath = path.resolve(rawPath);
    const directory = path.dirname(resolvedPath);

    if (!fs.existsSync(directory)) {
      fs.mkdirSync(directory, { recursive: true });
    }

    const fullPage = step.options.fullPage !== false;
    await context.browserSession.takeScreenshot(resolvedPath, fullPage);

    context.storeArtifact(`screenshot_${step.id}`, resolvedPath);
    return resolvedPath;
  }
}
