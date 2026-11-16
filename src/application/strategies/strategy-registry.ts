import { IWorkflowExecutionStrategy } from '../../domain/strategies/workflow-execution-strategy.interface.js';
import { FailFastExecutionStrategy } from './fail-fast-strategy.js';
import { RetryWithBackoffExecutionStrategy } from './retry-with-backoff-strategy.js';
import { DryRunExecutionStrategy } from './dry-run-strategy.js';

/**
 * Registry and resolver for workflow execution strategies.
 * Facilitates open-source extensibility by allowing custom runtime strategies to be registered.
 */
export class StrategyRegistry {
  private readonly strategies: Map<string, IWorkflowExecutionStrategy> = new Map();

  constructor() {
    this.registerStrategy(new FailFastExecutionStrategy());
    this.registerStrategy(new RetryWithBackoffExecutionStrategy());
    this.registerStrategy(new DryRunExecutionStrategy());
  }

  /**
   * Registers a strategy instance. Overwrites existing strategy if matching name.
   *
   * @param strategy - The strategy implementation to register.
   */
  public registerStrategy(strategy: IWorkflowExecutionStrategy): void {
    this.strategies.set(strategy.getName().toLowerCase(), strategy);
  }

  /**
   * Resolves a strategy instance by name.
   *
   * @param strategyName - Strategy identifier (e.g. 'fail-fast', 'retry-with-backoff', 'dry-run').
   * @returns The resolved execution strategy.
   * @throws Error if the requested strategy is not found in the registry.
   */
  public resolveStrategy(strategyName: string): IWorkflowExecutionStrategy {
    const strategy = this.strategies.get(strategyName.toLowerCase());
    if (!strategy) {
      const available = Array.from(this.strategies.keys()).join(', ');
      throw new Error(`Strategy "${strategyName}" not found. Available strategies: [${available}]`);
    }
    return strategy;
  }
}
