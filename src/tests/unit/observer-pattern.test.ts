import { describe, it, expect, vi, afterEach } from 'vitest';
import { WorkflowEventBroadcaster } from '../../application/observers/workflow-event-broadcaster.js';
import { ConsoleLoggerObserver } from '../../application/observers/console-logger-observer.js';
import { MetricsCollectorObserver } from '../../application/observers/metrics-collector-observer.js';
import { JsonReporterObserver } from '../../application/observers/json-reporter-observer.js';
import { IWorkflowObserver } from '../../domain/observers/workflow-observer.interface.js';
import { IWorkflowEvent } from '../../domain/events/workflow-event.interface.js';
import { WorkflowEventType } from '../../domain/events/workflow-event-type.enum.js';
import { IsoTimestamp } from '../../domain/value-objects/iso-timestamp.vo.js';
import * as fs from 'fs';
import * as path from 'path';

describe('Observer Design Pattern Tests', () => {
  const tempReportFile = path.resolve('./temp_test_report.json');

  afterEach(() => {
    if (fs.existsSync(tempReportFile)) {
      fs.unlinkSync(tempReportFile);
    }
  });

  describe('WorkflowEventBroadcaster (Subject)', () => {
    it('should attach and notify all registered observers', async () => {
      const broadcaster = new WorkflowEventBroadcaster();
      const mockObserver1: IWorkflowObserver = {
        getName: () => 'Mock1',
        update: vi.fn()
      };
      const mockObserver2: IWorkflowObserver = {
        getName: () => 'Mock2',
        update: vi.fn()
      };

      broadcaster.attach(mockObserver1);
      broadcaster.attach(mockObserver2);

      expect(broadcaster.getObservers().length).toBe(2);

      const event: IWorkflowEvent = {
        eventId: 'evt-1',
        eventType: WorkflowEventType.WORKFLOW_STARTED,
        workflowId: 'wf-test',
        timestamp: IsoTimestamp.now(),
        payload: { name: 'Test' }
      };

      await broadcaster.notify(event);

      expect(mockObserver1.update).toHaveBeenCalledWith(event);
      expect(mockObserver2.update).toHaveBeenCalledWith(event);
    });

    it('should detach observers correctly', async () => {
      const broadcaster = new WorkflowEventBroadcaster();
      const mockObserver: IWorkflowObserver = {
        getName: () => 'MockObserver',
        update: vi.fn()
      };

      broadcaster.attach(mockObserver);
      broadcaster.detach(mockObserver);

      expect(broadcaster.getObservers().length).toBe(0);

      const event: IWorkflowEvent = {
        eventId: 'evt-2',
        eventType: WorkflowEventType.WORKFLOW_COMPLETED,
        workflowId: 'wf-test',
        timestamp: IsoTimestamp.now(),
        payload: {}
      };

      await broadcaster.notify(event);
      expect(mockObserver.update).not.toHaveBeenCalled();
    });

    it('should isolate errors thrown by observers without breaking notification pipeline', async () => {
      const broadcaster = new WorkflowEventBroadcaster();
      const failingObserver: IWorkflowObserver = {
        getName: () => 'FailingObserver',
        update: () => {
          throw new Error('Simulated observer failure');
        }
      };
      const resilientObserver: IWorkflowObserver = {
        getName: () => 'ResilientObserver',
        update: vi.fn()
      };

      broadcaster.attach(failingObserver);
      broadcaster.attach(resilientObserver);

      const event: IWorkflowEvent = {
        eventId: 'evt-3',
        eventType: WorkflowEventType.STEP_COMPLETED,
        workflowId: 'wf-test',
        timestamp: IsoTimestamp.now(),
        payload: {}
      };

      await expect(broadcaster.notify(event)).resolves.not.toThrow();
      expect(resilientObserver.update).toHaveBeenCalledWith(event);
    });
  });

  describe('MetricsCollectorObserver', () => {
    it('should aggregate durations, step status counts, and generate ISO 8601 metrics report', async () => {
      const metrics = new MetricsCollectorObserver();
      const startTime = IsoTimestamp.now();

      metrics.update({
        eventId: 'evt-start',
        eventType: WorkflowEventType.WORKFLOW_STARTED,
        workflowId: 'wf-metrics',
        timestamp: startTime,
        payload: {}
      });

      metrics.update({
        eventId: 'evt-s1',
        eventType: WorkflowEventType.STEP_COMPLETED,
        workflowId: 'wf-metrics',
        stepId: 'step-1',
        timestamp: IsoTimestamp.now(),
        payload: { durationMs: 150 }
      });

      metrics.update({
        eventId: 'evt-s2',
        eventType: WorkflowEventType.STEP_FAILED,
        workflowId: 'wf-metrics',
        stepId: 'step-2',
        timestamp: IsoTimestamp.now(),
        payload: { durationMs: 350 }
      });

      metrics.update({
        eventId: 'evt-end',
        eventType: WorkflowEventType.WORKFLOW_COMPLETED,
        workflowId: 'wf-metrics',
        timestamp: IsoTimestamp.now(),
        payload: {}
      });

      const report = metrics.generateReport();

      expect(report.workflowId).toBe('wf-metrics');
      expect(report.totalStepsExecuted).toBe(2);
      expect(report.successfulSteps).toBe(1);
      expect(report.failedSteps).toBe(1);
      expect(report.averageStepDurationMs).toBe(250);
      expect(report.minStepDurationMs).toBe(150);
      expect(report.maxStepDurationMs).toBe(350);
      expect(report.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/);
      expect(report.memoryUsageBytes.heapUsed).toBeGreaterThan(0);
    });
  });

  describe('JsonReporterObserver', () => {
    it('should record event logs and persist audit file upon completion', () => {
      const reporter = new JsonReporterObserver(tempReportFile);

      reporter.update({
        eventId: 'evt-audit-1',
        eventType: WorkflowEventType.WORKFLOW_STARTED,
        workflowId: 'wf-audit',
        timestamp: IsoTimestamp.now(),
        payload: { test: true }
      });

      reporter.update({
        eventId: 'evt-audit-2',
        eventType: WorkflowEventType.WORKFLOW_COMPLETED,
        workflowId: 'wf-audit',
        timestamp: IsoTimestamp.now(),
        payload: { test: true }
      });

      expect(fs.existsSync(tempReportFile)).toBe(true);
      const parsed = JSON.parse(fs.readFileSync(tempReportFile, 'utf-8'));
      expect(parsed.schemaVersion).toBe('1.0.0');
      expect(parsed.totalEvents).toBe(2);
      expect(parsed.events[0].eventId).toBe('evt-audit-1');
    });
  });
});
