import { IWorkflowObserver } from '../../domain/observers/workflow-observer.interface.js';
import { IWorkflowEvent } from '../../domain/events/workflow-event.interface.js';
import { WorkflowEventType } from '../../domain/events/workflow-event-type.enum.js';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Concrete Observer that collects events and outputs an open-standard JSON audit file upon workflow completion.
 */
export class JsonReporterObserver implements IWorkflowObserver {
  private readonly observerName: string;
  private readonly targetFilePath?: string;
  private readonly eventLogs: Array<{
    eventId: string;
    eventType: string;
    workflowId: string;
    stepId?: string;
    timestamp: string;
    payload: unknown;
  }> = [];

  constructor(targetFilePath?: string, observerName: string = 'JsonReporterObserver') {
    this.targetFilePath = targetFilePath;
    this.observerName = observerName;
  }

  public getName(): string {
    return this.observerName;
  }

  public update(event: IWorkflowEvent): void {
    this.eventLogs.push({
      eventId: event.eventId,
      eventType: event.eventType,
      workflowId: event.workflowId,
      stepId: event.stepId,
      timestamp: event.timestamp.toString(),
      payload: event.payload
    });

    if (
      (event.eventType === WorkflowEventType.WORKFLOW_COMPLETED ||
        event.eventType === WorkflowEventType.WORKFLOW_FAILED) &&
      this.targetFilePath
    ) {
      this.writeReportFile();
    }
  }

  public getRecordedLogs(): ReadonlyArray<unknown> {
    return this.eventLogs;
  }

  private writeReportFile(): void {
    if (!this.targetFilePath) {
      return;
    }

    try {
      const resolvedDirectory = path.dirname(path.resolve(this.targetFilePath));
      if (!fs.existsSync(resolvedDirectory)) {
        fs.mkdirSync(resolvedDirectory, { recursive: true });
      }

      const reportPayload = {
        standard: 'ISO/IEC 25010 Interoperable Automation Report',
        schemaVersion: '1.0.0',
        totalEvents: this.eventLogs.length,
        events: this.eventLogs
      };

      fs.writeFileSync(this.targetFilePath, JSON.stringify(reportPayload, null, 2), 'utf-8');
      process.stdout.write(`[JsonReporterObserver] Execution audit report written to: ${this.targetFilePath}\n`);
    } catch (writeError: unknown) {
      const message = writeError instanceof Error ? writeError.message : String(writeError);
      process.stderr.write(`[JsonReporterObserver] Failed writing audit report: ${message}\n`);
    }
  }
}
