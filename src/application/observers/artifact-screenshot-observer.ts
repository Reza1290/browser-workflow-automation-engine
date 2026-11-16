import { IWorkflowObserver } from '../../domain/observers/workflow-observer.interface.js';
import { IWorkflowEvent } from '../../domain/events/workflow-event.interface.js';
import { WorkflowEventType } from '../../domain/events/workflow-event-type.enum.js';
import { IBrowserSession } from '../../domain/browser/browser-session.interface.js';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Concrete Observer that captures full-page failure screenshots when a step fails.
 */
export class ArtifactScreenshotObserver implements IWorkflowObserver {
  private readonly observerName: string;
  private readonly browserSession: IBrowserSession;
  private readonly outputDirectory: string;

  constructor(
    browserSession: IBrowserSession,
    outputDirectory: string = './screenshots',
    observerName: string = 'ArtifactScreenshotObserver'
  ) {
    this.observerName = observerName;
    this.browserSession = browserSession;
    this.outputDirectory = outputDirectory;
  }

  public getName(): string {
    return this.observerName;
  }

  public async update(event: IWorkflowEvent): Promise<void> {
    if (event.eventType !== WorkflowEventType.STEP_FAILED) {
      return;
    }

    if (this.browserSession.isSimulated()) {
      return;
    }

    try {
      if (!fs.existsSync(this.outputDirectory)) {
        fs.mkdirSync(this.outputDirectory, { recursive: true });
      }

      const sanitizedStepId = (event.stepId ?? 'unknown-step').replace(/[^a-zA-Z0-9_-]/g, '_');
      const timestampString = event.timestamp.toString().replace(/[:.]/g, '-');
      const fileName = `failure_${sanitizedStepId}_${timestampString}.png`;
      const fullPath = path.resolve(this.outputDirectory, fileName);

      await this.browserSession.takeScreenshot(fullPath, true);
      process.stdout.write(`[ArtifactScreenshotObserver] Saved failure screenshot to: ${fullPath}\n`);
    } catch (captureError: unknown) {
      const message = captureError instanceof Error ? captureError.message : String(captureError);
      process.stderr.write(`[ArtifactScreenshotObserver] Failed to capture screenshot: ${message}\n`);
    }
  }
}
