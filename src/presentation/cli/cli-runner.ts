#!/usr/bin/env node
import { WorkflowEngine } from '../../application/engine/workflow-engine.js';
import { StrategyRegistry } from '../../application/strategies/strategy-registry.js';
import { StandardStepHandlerFactory } from '../../infrastructure/factories/steps/standard-step-handler-factory.js';
import { DynamicBrowserFactory } from '../../infrastructure/factories/browser/dynamic-browser-factory.js';
import { FileWorkflowRepository } from '../../infrastructure/persistence/file-workflow-repository.js';
import { ExecutionStatus } from '../../domain/value-objects/execution-status.vo.js';
import { ExitCode } from './exit-code.enum.js';
import { IsoTimestamp } from '../../domain/value-objects/iso-timestamp.vo.js';

interface CliArguments {
  workflowPath?: string;
  strategyOverride?: string;
  browserOverride?: string;
  headless?: boolean;
  dryRun?: boolean;
  reportPath?: string;
}

function parseCliArguments(argv: string[]): CliArguments {
  const args: CliArguments = {};
  for (let i = 2; i < argv.length; i++) {
    const current = argv[i];
    if (current === '--workflow' || current === '-w') {
      args.workflowPath = argv[++i];
    } else if (current === '--strategy' || current === '-s') {
      args.strategyOverride = argv[++i];
    } else if (current === '--browser' || current === '-b') {
      args.browserOverride = argv[++i];
    } else if (current === '--headless') {
      args.headless = argv[++i] !== 'false';
    } else if (current === '--dry-run') {
      args.dryRun = true;
    } else if (current === '--report' || current === '-r') {
      args.reportPath = argv[++i];
    } else if (current === '--help' || current === '-h') {
      printUsage();
      process.exit(ExitCode.SUCCESS);
    }
  }
  return args;
}

function printUsage(): void {
  process.stdout.write(`
Browser Workflow Automation Engine (TypeScript + Playwright)
Clean Code Architecture | Strategy, Factory Method, and Observer Design Patterns

Usage:
  workflow-engine --workflow <path-to-workflow.json> [options]

Options:
  -w, --workflow <path>   Path to the JSON workflow definition file (required)
  -s, --strategy <name>   Strategy override: fail-fast | retry-with-backoff | dry-run
  -b, --browser <name>    Browser driver: chromium | firefox | webkit | simulated
  --headless <bool>       Run browser in headless mode (default: true)
  --dry-run               Simulate execution without launching real browser
  -r, --report <path>     Write ISO-compliant execution report JSON to target file
  -h, --help              Display this help message

Example:
  npx tsx src/presentation/cli/cli-runner.ts --workflow examples/workflows/wikipedia-research.json
`);
}

/**
 * Composition Root executing the CLI application.
 */
export async function main(): Promise<void> {
  const args = parseCliArguments(process.argv);

  if (!args.workflowPath) {
    process.stderr.write(`[Error] Missing required parameter: --workflow <path>\n`);
    printUsage();
    process.exit(ExitCode.CONFIGURATION_ERROR);
  }

  process.stdout.write(`[${IsoTimestamp.now().toString()}] [BOOTSTRAP] Initializing Workflow Engine...\n`);

  try {
    const repository = new FileWorkflowRepository();
    const workflow = repository.loadFromFile(args.workflowPath);

    if (args.strategyOverride) {
      workflow.configuration.strategy = args.strategyOverride as 'fail-fast' | 'retry-with-backoff' | 'dry-run';
    }
    if (args.dryRun) {
      workflow.configuration.strategy = 'dry-run';
    }
    if (args.browserOverride) {
      workflow.configuration.browserType = args.browserOverride as 'chromium' | 'firefox' | 'webkit';
    }
    if (args.headless !== undefined) {
      workflow.configuration.headless = args.headless;
    }

    const browserType = workflow.configuration.browserType ?? 'chromium';
    const browserFactory = new DynamicBrowserFactory(browserType);
    const stepHandlerFactory = new StandardStepHandlerFactory();
    const strategyRegistry = new StrategyRegistry();

    const engine = new WorkflowEngine({
      browserFactory,
      stepHandlerFactory,
      strategyRegistry,
      enableConsoleLog: true,
      jsonReportPath: args.reportPath
    });

    const executionResult = await engine.executeWorkflow(workflow);
    const metrics = engine.getLastMetricsReport();

    process.stdout.write('\n--- EXECUTION SUMMARY ---\n');
    process.stdout.write(`Workflow ID: ${executionResult.workflowId}\n`);
    process.stdout.write(`Final Status: ${executionResult.status}\n`);
    process.stdout.write(`Started At: ${executionResult.startedAt.toString()}\n`);
    process.stdout.write(`Completed At: ${executionResult.completedAt.toString()}\n`);
    process.stdout.write(`Duration: ${executionResult.totalDurationMilliseconds} ms\n`);
    process.stdout.write(`Steps: ${executionResult.successfulSteps} passed, ${executionResult.failedSteps} failed, ${executionResult.skippedSteps} skipped\n`);

    if (metrics) {
      process.stdout.write(`Avg Step Duration: ${metrics.averageStepDurationMs} ms\n`);
      process.stdout.write(`Memory Heap Used: ${(metrics.memoryUsageBytes.heapUsed / 1024 / 1024).toFixed(2)} MB\n`);
    }

    if (executionResult.status === ExecutionStatus.SUCCESS) {
      process.exit(ExitCode.SUCCESS);
    } else {
      process.stderr.write(`Execution failed: ${executionResult.errorMessage}\n`);
      process.exit(ExitCode.EXECUTION_FAILURE);
    }
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    process.stderr.write(`[FatalError] ${errorMessage}\n`);
    process.exit(ExitCode.VALIDATION_FAILURE);
  }
}

// Invoke main when run directly
if (process.argv[1] && process.argv[1].endsWith('cli-runner.ts')) {
  main();
}
