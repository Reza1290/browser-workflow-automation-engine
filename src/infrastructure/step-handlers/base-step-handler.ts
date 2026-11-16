import { IStepHandler } from '../../domain/factories/step-handler-factory.interface.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { StepExecutionResult } from '../../domain/entities/execution-result.entity.js';
import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';
import { ExecutionStatus } from '../../domain/value-objects/execution-status.vo.js';
import { IsoTimestamp } from '../../domain/value-objects/iso-timestamp.vo.js';
import { WorkflowEventType } from '../../domain/events/workflow-event-type.enum.js';
import { randomUUID } from 'crypto';

/**
 * Abstract Base Step Handler implementing template execution lifecycle with event dispatching.
 */
export abstract class BaseStepHandler implements IStepHandler {
  /**
   * Internal execution logic implemented by specialized concrete handlers.
   *
   * @param step - Step configuration entity.
   * @param context - Workflow execution context.
   * @returns Extracted data or undefined.
   */
  protected abstract executeInternal(
    step: WorkflowStep,
    context: IWorkflowContext
  ): Promise<unknown>;

  public async execute(
    step: WorkflowStep,
    context: IWorkflowContext
  ): Promise<StepExecutionResult> {
    const startedAt = IsoTimestamp.now();
    step.markInProgress();

    await context.eventSubject.notify({
      eventId: randomUUID(),
      eventType: WorkflowEventType.STEP_STARTED,
      workflowId: context.workflow.id,
      stepId: step.id,
      timestamp: startedAt,
      payload: {
        name: step.name,
        type: step.type,
        targetSelector: step.targetSelector
      }
    });

    try {
      const extractedData = await this.executeInternal(step, context);
      const completedAt = IsoTimestamp.now();
      const durationMilliseconds = completedAt.toEpochMilliseconds() - startedAt.toEpochMilliseconds();

      step.markSuccess();

      await context.eventSubject.notify({
        eventId: randomUUID(),
        eventType: WorkflowEventType.STEP_COMPLETED,
        workflowId: context.workflow.id,
        stepId: step.id,
        timestamp: completedAt,
        payload: {
          name: step.name,
          durationMs: durationMilliseconds,
          extractedData
        }
      });

      return {
        stepId: step.id,
        stepName: step.name,
        status: ExecutionStatus.SUCCESS,
        startedAt,
        completedAt,
        durationMilliseconds,
        extractedData
      };
    } catch (executionError: unknown) {
      const completedAt = IsoTimestamp.now();
      const durationMilliseconds = completedAt.toEpochMilliseconds() - startedAt.toEpochMilliseconds();
      const errorMessage = executionError instanceof Error ? executionError.message : String(executionError);

      step.markFailure(errorMessage);

      await context.eventSubject.notify({
        eventId: randomUUID(),
        eventType: WorkflowEventType.STEP_FAILED,
        workflowId: context.workflow.id,
        stepId: step.id,
        timestamp: completedAt,
        payload: {
          name: step.name,
          durationMs: durationMilliseconds,
          errorMessage
        }
      });

      return {
        stepId: step.id,
        stepName: step.name,
        status: ExecutionStatus.FAILURE,
        startedAt,
        completedAt,
        durationMilliseconds,
        errorMessage
      };
    }
  }
}
