/**
 * Demonstration script showing programmatic usage of the Browser Workflow Automation Engine.
 * Illustrates custom observer registration, strategy invocation, and execution lifecycle.
 */
import {
  WorkflowEngine,
  StandardStepHandlerFactory,
  DynamicBrowserFactory,
  FileWorkflowRepository,
  StrategyRegistry,
  IWorkflowObserver,
  IWorkflowEvent,
  WorkflowEventType
} from '../src/index.js';
import * as path from 'path';

/**
 * Custom open-source telemetry observer demonstrating interoperability.
 */
class OpenTelemetryStyleObserver implements IWorkflowObserver {
  public getName(): string {
    return 'OpenTelemetryStyleObserver';
  }

  public update(event: IWorkflowEvent): void {
    if (event.eventType === WorkflowEventType.STEP_COMPLETED) {
      const payload = event.payload as { name?: string; durationMs?: number };
      process.stdout.write(
        `[TelemetryTrace] span_id=${event.eventId.slice(0, 8)} step="${payload.name}" duration_ms=${payload.durationMs}\n`
      );
    }
  }
}

async function runDemo(): Promise<void> {
  process.stdout.write('=== BROWSER WORKFLOW AUTOMATION ENGINE DEMO ===\n\n');

  const workflowPath = path.resolve('examples/workflows/e-commerce-search.json');
  const repository = new FileWorkflowRepository();
  const workflow = repository.loadFromFile(workflowPath);

  // Composition root
  const browserFactory = new DynamicBrowserFactory('chromium');
  const stepHandlerFactory = new StandardStepHandlerFactory();
  const strategyRegistry = new StrategyRegistry();
  const telemetryObserver = new OpenTelemetryStyleObserver();

  const engine = new WorkflowEngine({
    browserFactory,
    stepHandlerFactory,
    strategyRegistry,
    customObservers: [telemetryObserver],
    enableConsoleLog: true,
    jsonReportPath: './reports/demo_execution_report.json'
  });

  process.stdout.write(`Executing workflow: ${workflow.name} [ID: ${workflow.id}]...\n\n`);
  const result = await engine.executeWorkflow(workflow);

  process.stdout.write('\n=== FINAL RESULT ===\n');
  process.stdout.write(`Status: ${result.status}\n`);
  process.stdout.write(`Total Duration: ${result.totalDurationMilliseconds} ms\n`);
  process.stdout.write(`Extracted Artifacts: ${JSON.stringify(result.extractedArtifacts, null, 2)}\n`);

  const metrics = engine.getLastMetricsReport();
  if (metrics) {
    process.stdout.write(`\n=== PERFORMANCE METRICS ===\n`);
    process.stdout.write(`Average Step Duration: ${metrics.averageStepDurationMs} ms\n`);
    process.stdout.write(`Memory Heap Used: ${(metrics.memoryUsageBytes.heapUsed / 1024 / 1024).toFixed(2)} MB\n`);
  }
}

runDemo().catch((error) => {
  process.stderr.write(`Demo execution failed: ${error}\n`);
  process.exit(1);
});
