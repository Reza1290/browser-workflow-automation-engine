import { describe, it, expect } from 'vitest';
import { WorkflowEngine } from '../../application/engine/workflow-engine.js';
import { Workflow } from '../../domain/entities/workflow.entity.js';
import { StepType } from '../../domain/value-objects/step-type.vo.js';
import { ExecutionStatus } from '../../domain/value-objects/execution-status.vo.js';
import { SimulatedBrowserFactory } from '../../infrastructure/factories/browser/simulated-browser-factory.js';
import { ChromiumBrowserFactory } from '../../infrastructure/factories/browser/chromium-browser-factory.js';
import { StandardStepHandlerFactory } from '../../infrastructure/factories/steps/standard-step-handler-factory.js';
import { StrategyRegistry } from '../../application/strategies/strategy-registry.js';

describe('Workflow Engine Integration Tests', () => {
  it('should orchestrate workflow end-to-end using SimulatedBrowserFactory and FailFast strategy', async () => {
    const workflow = new Workflow({
      id: 'wf-integration-simulated',
      name: 'Simulated Integration Workflow',
      configuration: {
        strategy: 'fail-fast',
        captureScreenshots: false
      },
      steps: [
        {
          id: 'step-nav',
          name: 'Navigate to App',
          type: StepType.NAVIGATE,
          inputPayload: 'https://example.com'
        },
        {
          id: 'step-type',
          name: 'Fill Search Input',
          type: StepType.TYPE,
          targetSelector: '#search-box',
          inputPayload: 'Design Patterns'
        },
        {
          id: 'step-extract',
          name: 'Extract Page Title',
          type: StepType.EXTRACT,
          targetSelector: '#search-box',
          options: { variableName: 'query' }
        }
      ]
    });

    const engine = new WorkflowEngine({
      browserFactory: new SimulatedBrowserFactory(),
      stepHandlerFactory: new StandardStepHandlerFactory(),
      strategyRegistry: new StrategyRegistry(),
      enableConsoleLog: false
    });

    const result = await engine.executeWorkflow(workflow);

    expect(result.status).toBe(ExecutionStatus.SUCCESS);
    expect(result.successfulSteps).toBe(3);
    expect(result.failedSteps).toBe(0);
    expect(result.extractedArtifacts['query']).toBe('Design Patterns');

    const metrics = engine.getLastMetricsReport();
    expect(metrics).toBeDefined();
    expect(metrics?.totalStepsExecuted).toBe(3);
  });

  it('should execute live browser automation using ChromiumBrowserFactory on local HTML data URI', async () => {
    const htmlContent = encodeURIComponent(`
      <!DOCTYPE html>
      <html>
        <head><title>Automation Test</title></head>
        <body>
          <h1 id="headline">Browser Automation Engine</h1>
          <input id="input-name" type="text" />
          <button id="btn-submit" onclick="document.getElementById('headline').innerText = 'Submitted: ' + document.getElementById('input-name').value">Submit</button>
        </body>
      </html>
    `);
    const dataUrl = `data:text/html;charset=utf-8,${htmlContent}`;

    const workflow = new Workflow({
      id: 'wf-integration-live-chromium',
      name: 'Live Chromium Workflow',
      configuration: {
        browserType: 'chromium',
        headless: true,
        strategy: 'fail-fast',
        captureScreenshots: false
      },
      steps: [
        {
          id: 'step-live-nav',
          name: 'Navigate to Data URI',
          type: StepType.NAVIGATE,
          inputPayload: dataUrl
        },
        {
          id: 'step-live-type',
          name: 'Fill Input',
          type: StepType.TYPE,
          targetSelector: '#input-name',
          inputPayload: 'Playwright Typescript'
        },
        {
          id: 'step-live-click',
          name: 'Click Submit',
          type: StepType.CLICK,
          targetSelector: '#btn-submit'
        },
        {
          id: 'step-live-assert',
          name: 'Assert Headline Changed',
          type: StepType.ASSERT_TEXT,
          targetSelector: '#headline',
          inputPayload: 'Submitted: Playwright Typescript'
        },
        {
          id: 'step-live-extract',
          name: 'Extract Headline Text',
          type: StepType.EXTRACT,
          targetSelector: '#headline',
          options: { variableName: 'finalHeadline' }
        }
      ]
    });

    const engine = new WorkflowEngine({
      browserFactory: new ChromiumBrowserFactory(),
      stepHandlerFactory: new StandardStepHandlerFactory(),
      strategyRegistry: new StrategyRegistry(),
      enableConsoleLog: false
    });

    const result = await engine.executeWorkflow(workflow);

    expect(result.status).toBe(ExecutionStatus.SUCCESS);
    expect(result.successfulSteps).toBe(5);
    expect(result.failedSteps).toBe(0);
    expect(result.extractedArtifacts['finalHeadline']).toBe('Submitted: Playwright Typescript');
  }, 30000);
});
