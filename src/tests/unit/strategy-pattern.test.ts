import { describe, it, expect } from 'vitest';
import { FailFastExecutionStrategy } from '../../application/strategies/fail-fast-strategy.js';
import { RetryWithBackoffExecutionStrategy } from '../../application/strategies/retry-with-backoff-strategy.js';
import { DryRunExecutionStrategy } from '../../application/strategies/dry-run-strategy.js';
import { StrategyRegistry } from '../../application/strategies/strategy-registry.js';
import { Workflow } from '../../domain/entities/workflow.entity.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { StepType } from '../../domain/value-objects/step-type.vo.js';
import { ExecutionStatus } from '../../domain/value-objects/execution-status.vo.js';
import { DefaultWorkflowContext } from '../../application/context/default-workflow-context.js';
import { WorkflowEventBroadcaster } from '../../application/observers/workflow-event-broadcaster.js';
import { SimulatedBrowserSession } from '../../infrastructure/playwright/simulated-browser-session.js';
import { StandardStepHandlerFactory } from '../../infrastructure/factories/steps/standard-step-handler-factory.js';

describe('Strategy Design Pattern Tests', () => {
  function createTestContext(stepsDef: Array<{ id: string; name: string; type: StepType; inputPayload?: string; targetSelector?: string }>) {
    const workflow = new Workflow({
      id: 'test-wf-001',
      name: 'Strategy Test Workflow',
      steps: stepsDef
    });
    const browserSession = new SimulatedBrowserSession();
    const stepHandlerFactory = new StandardStepHandlerFactory();
    const eventSubject = new WorkflowEventBroadcaster();

    const context = new DefaultWorkflowContext({
      workflow,
      browserSession,
      stepHandlerFactory,
      eventSubject
    });

    return { workflow, context };
  }

  describe('FailFastExecutionStrategy', () => {
    it('should halt execution and mark remaining steps as SKIPPED upon encountering a failure', async () => {
      const { workflow, context } = createTestContext([
        { id: 'step-1', name: 'Valid Step', type: StepType.WAIT, inputPayload: '10' },
        { id: 'step-2', name: 'Failing Step', type: StepType.NAVIGATE, inputPayload: '' }, // empty URL triggers failure
        { id: 'step-3', name: 'Subsequent Step', type: StepType.WAIT, inputPayload: '10' }
      ]);

      const strategy = new FailFastExecutionStrategy();
      const result = await strategy.execute(context, workflow.getSteps());

      expect(result.status).toBe(ExecutionStatus.FAILURE);
      expect(result.successfulSteps).toBe(1);
      expect(result.failedSteps).toBe(1);
      expect(result.skippedSteps).toBe(1);

      const stepResults = result.stepResults;
      expect(stepResults[0]?.status).toBe(ExecutionStatus.SUCCESS);
      expect(stepResults[1]?.status).toBe(ExecutionStatus.FAILURE);
      expect(stepResults[2]?.status).toBe(ExecutionStatus.SKIPPED);
    });

    it('should successfully complete when all steps succeed', async () => {
      const { workflow, context } = createTestContext([
        { id: 'step-1', name: 'Step 1', type: StepType.WAIT, inputPayload: '10' },
        { id: 'step-2', name: 'Step 2', type: StepType.WAIT, inputPayload: '20' }
      ]);

      const strategy = new FailFastExecutionStrategy();
      const result = await strategy.execute(context, workflow.getSteps());

      expect(result.status).toBe(ExecutionStatus.SUCCESS);
      expect(result.successfulSteps).toBe(2);
      expect(result.failedSteps).toBe(0);
      expect(result.skippedSteps).toBe(0);
    });
  });

  describe('RetryWithBackoffExecutionStrategy', () => {
    it('should attempt retries up to maxRetries before failing', async () => {
      const { workflow, context } = createTestContext([
        { id: 'retry-step', name: 'Step Requiring Retry', type: StepType.NAVIGATE, inputPayload: '' }
      ]);

      const strategy = new RetryWithBackoffExecutionStrategy({
        maxRetries: 2,
        baseDelayMilliseconds: 10,
        backoffFactor: 2
      });

      const result = await strategy.execute(context, workflow.getSteps());
      expect(result.status).toBe(ExecutionStatus.FAILURE);
      expect(result.failedSteps).toBe(1);
    });
  });

  describe('DryRunExecutionStrategy', () => {
    it('should validate steps without invoking real browser commands', async () => {
      const { workflow, context } = createTestContext([
        { id: 'dry-1', name: 'Valid URL', type: StepType.NAVIGATE, inputPayload: 'https://example.com' },
        { id: 'dry-2', name: 'Valid Click', type: StepType.CLICK, targetSelector: '#submit' }
      ]);

      const strategy = new DryRunExecutionStrategy();
      const result = await strategy.execute(context, workflow.getSteps());

      expect(result.status).toBe(ExecutionStatus.SUCCESS);
      expect(result.successfulSteps).toBe(2);
      expect(result.extractedArtifacts.simulationMode).toBe(true);
    });

    it('should flag validation errors statically during dry run', async () => {
      const { workflow, context } = createTestContext([
        { id: 'invalid-nav', name: 'Invalid URL', type: StepType.NAVIGATE, inputPayload: 'not-a-valid-url' }
      ]);

      const strategy = new DryRunExecutionStrategy();
      const result = await strategy.execute(context, workflow.getSteps());

      expect(result.status).toBe(ExecutionStatus.FAILURE);
      expect(result.errorMessage).toContain('requires a valid HTTP/HTTPS URL');
    });
  });

  describe('StrategyRegistry', () => {
    it('should register and resolve built-in and custom strategies', () => {
      const registry = new StrategyRegistry();

      expect(registry.resolveStrategy('fail-fast')).toBeInstanceOf(FailFastExecutionStrategy);
      expect(registry.resolveStrategy('retry-with-backoff')).toBeInstanceOf(RetryWithBackoffExecutionStrategy);
      expect(registry.resolveStrategy('dry-run')).toBeInstanceOf(DryRunExecutionStrategy);

      expect(() => registry.resolveStrategy('non-existent')).toThrowError('not found');
    });
  });
});
