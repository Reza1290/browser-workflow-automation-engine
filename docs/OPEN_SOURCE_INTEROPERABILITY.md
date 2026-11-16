# Open Source Interoperability and Extension Guide

The Browser Workflow Automation Engine is engineered from the ground up for open-source interoperability. This guide demonstrates how external developers and organizations can integrate with the engine and extend its core capabilities.

---

## 1. Creating and Registering a Custom Step Handler

Developers can implement custom actions (such as database auditing, external API calls, or specialized DOM manipulations) by implementing the `IStepHandler` interface and registering it with the `StandardStepHandlerFactory`.

```typescript
import {
  IStepHandler,
  WorkflowStep,
  IWorkflowContext,
  StepExecutionResult,
  ExecutionStatus,
  IsoTimestamp,
  StandardStepHandlerFactory
} from 'browser-workflow-automation-engine';

export class DatabaseAuditStepHandler implements IStepHandler {
  public async execute(
    step: WorkflowStep,
    context: IWorkflowContext
  ): Promise<StepExecutionResult> {
    const startedAt = IsoTimestamp.now();

    // Custom integration logic (e.g., query database or external service)
    const auditRecord = {
      workflowId: context.workflow.id,
      timestamp: startedAt.toString(),
      metadata: step.options
    };

    const completedAt = IsoTimestamp.now();
    return {
      stepId: step.id,
      stepName: step.name,
      status: ExecutionStatus.SUCCESS,
      startedAt,
      completedAt,
      durationMilliseconds: completedAt.toEpochMilliseconds() - startedAt.toEpochMilliseconds(),
      extractedData: auditRecord
    };
  }
}

// Registering with the factory:
const stepFactory = new StandardStepHandlerFactory();
stepFactory.registerCustomHandler('DATABASE_AUDIT', () => new DatabaseAuditStepHandler());
```

---

## 2. Implementing a Custom Telemetry Observer

The engine uses the **Observer Pattern** to decouple telemetry from workflow execution. To stream events to an external system (such as Prometheus, Datadog, Slack, or OpenTelemetry), implement `IWorkflowObserver`:

```typescript
import {
  IWorkflowObserver,
  IWorkflowEvent,
  WorkflowEventType
} from 'browser-workflow-automation-engine';

export class WebhookTelemetryObserver implements IWorkflowObserver {
  private readonly webhookUrl: string;

  constructor(webhookUrl: string) {
    this.webhookUrl = webhookUrl;
  }

  public getName(): string {
    return 'WebhookTelemetryObserver';
  }

  public async update(event: IWorkflowEvent): Promise<void> {
    if (event.eventType === WorkflowEventType.WORKFLOW_FAILED) {
      await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alert: 'Workflow Execution Failed',
          workflowId: event.workflowId,
          timestamp: event.timestamp.toString(),
          details: event.payload
        })
      });
    }
  }
}
```

---

## 3. Creating a Custom Execution Strategy

To introduce specialized algorithmic control (for example, a **CanaryExecutionStrategy** or **ParallelStepExecutionStrategy**), implement `IWorkflowExecutionStrategy`:

```typescript
import {
  IWorkflowExecutionStrategy,
  IWorkflowContext,
  WorkflowStep,
  WorkflowExecutionResult,
  StrategyRegistry
} from 'browser-workflow-automation-engine';

export class CustomBenchmarkStrategy implements IWorkflowExecutionStrategy {
  public getName(): string {
    return 'benchmark';
  }

  public async execute(
    context: IWorkflowContext,
    steps: ReadonlyArray<WorkflowStep>
  ): Promise<WorkflowExecutionResult> {
    // Custom execution and benchmarking logic
    // ...
  }
}

// Registering the custom strategy:
const strategyRegistry = new StrategyRegistry();
strategyRegistry.registerStrategy(new CustomBenchmarkStrategy());
```

---

## 4. Integration into CI/CD Pipelines

The engine supports standardized exit codes and machine-readable JSON reports for CI/CD tools (GitHub Actions, GitLab CI, Jenkins):

```yaml
# Example GitHub Actions step
- name: Execute Workflow Automation
  run: |
    npx workflow-engine \
      --workflow examples/workflows/e-commerce-search.json \
      --report ./reports/ci-audit.json \
      --headless true
```
