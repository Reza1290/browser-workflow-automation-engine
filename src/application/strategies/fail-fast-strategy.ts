import { IWorkflowExecutionStrategy } from '../../domain/strategies/workflow-execution-strategy.interface.js';
import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { WorkflowExecutionResult } from '../../domain/entities/execution-result.entity.js';
import { ExecutionStatus } from '../../domain/value-objects/execution-status.vo.js';
import { IsoTimestamp } from '../../domain/value-objects/iso-timestamp.vo.js';
import { WorkflowEventType } from '../../domain/events/workflow-event-type.enum.js';
import { randomUUID } from 'crypto';

/**
 * Concrete Strategy implementing the Fail-Fast algorithm.
 * Stops execution immediately on the first encountered step failure and skips remaining steps.
 */
export class FailFastExecutionStrategy implements IWorkflowExecutionStrategy {
  public getName(): string {
    return 'fail-fast';
  }

  public async execute(
    context: IWorkflowContext,
    steps: ReadonlyArray<WorkflowStep>
  ): Promise<WorkflowExecutionResult> {
    const startedAt = IsoTimestamp.now();
    let hasFailed = false;
    let failureErrorMessage: string | undefined;

    for (let index = 0; index < steps.length; index++) {
      const step = steps[index]!;

      if (hasFailed) {
        step.markSkipped();
        const skippedTimestamp = IsoTimestamp.now();
        context.recordStepResult({
          stepId: step.id,
          stepName: step.name,
          status: ExecutionStatus.SKIPPED,
          startedAt: skippedTimestamp,
          completedAt: skippedTimestamp,
          durationMilliseconds: 0
        });

        await context.eventSubject.notify({
          eventId: randomUUID(),
          eventType: WorkflowEventType.STEP_SKIPPED,
          workflowId: context.workflow.id,
          stepId: step.id,
          timestamp: skippedTimestamp,
          payload: { name: step.name, reason: 'Previous step failed in fail-fast strategy' }
        });
        continue;
      }

      const handler = context.stepHandlerFactory.createHandler(step.type);
      const result = await handler.execute(step, context);
      context.recordStepResult(result);

      if (result.status === ExecutionStatus.FAILURE) {
        hasFailed = true;
        failureErrorMessage = result.errorMessage;
      }
    }

    const completedAt = IsoTimestamp.now();
    const totalDurationMilliseconds = completedAt.toEpochMilliseconds() - startedAt.toEpochMilliseconds();
    const recordedResults = context.getStepResults();

    const successfulSteps = recordedResults.filter((r) => r.status === ExecutionStatus.SUCCESS).length;
    const failedSteps = recordedResults.filter((r) => r.status === ExecutionStatus.FAILURE).length;
    const skippedSteps = recordedResults.filter((r) => r.status === ExecutionStatus.SKIPPED).length;

    return {
      workflowId: context.workflow.id,
      workflowName: context.workflow.name,
      status: hasFailed ? ExecutionStatus.FAILURE : ExecutionStatus.SUCCESS,
      startedAt,
      completedAt,
      totalDurationMilliseconds,
      totalSteps: steps.length,
      successfulSteps,
      failedSteps,
      skippedSteps,
      stepResults: [...recordedResults],
      extractedArtifacts: { ...context.extractedArtifacts },
      errorMessage: failureErrorMessage
    };
  }
}
