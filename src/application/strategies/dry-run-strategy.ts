import { IWorkflowExecutionStrategy } from '../../domain/strategies/workflow-execution-strategy.interface.js';
import { IWorkflowContext } from '../../domain/context/workflow-context.interface.js';
import { WorkflowStep } from '../../domain/entities/step.entity.js';
import { WorkflowExecutionResult } from '../../domain/entities/execution-result.entity.js';
import { ExecutionStatus } from '../../domain/value-objects/execution-status.vo.js';
import { IsoTimestamp } from '../../domain/value-objects/iso-timestamp.vo.js';
import { StepType } from '../../domain/value-objects/step-type.vo.js';
import { WorkflowEventType } from '../../domain/events/workflow-event-type.enum.js';
import { randomUUID } from 'crypto';

/**
 * Concrete Strategy that performs static validation and dry-run simulation of the workflow.
 * Emits simulation events without triggering live browser drivers.
 */
export class DryRunExecutionStrategy implements IWorkflowExecutionStrategy {
  public getName(): string {
    return 'dry-run';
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
      const stepStart = IsoTimestamp.now();

      await context.eventSubject.notify({
        eventId: randomUUID(),
        eventType: WorkflowEventType.STEP_STARTED,
        workflowId: context.workflow.id,
        stepId: step.id,
        timestamp: stepStart,
        payload: { name: step.name, type: step.type, isSimulation: true }
      });

      const validationError = this.validateStep(step);
      const stepEnd = IsoTimestamp.now();
      const durationMs = stepEnd.toEpochMilliseconds() - stepStart.toEpochMilliseconds();

      if (validationError) {
        step.markFailure(validationError);
        hasFailed = true;
        failureErrorMessage = validationError;

        context.recordStepResult({
          stepId: step.id,
          stepName: step.name,
          status: ExecutionStatus.FAILURE,
          startedAt: stepStart,
          completedAt: stepEnd,
          durationMilliseconds: durationMs,
          errorMessage: validationError
        });

        await context.eventSubject.notify({
          eventId: randomUUID(),
          eventType: WorkflowEventType.STEP_FAILED,
          workflowId: context.workflow.id,
          stepId: step.id,
          timestamp: stepEnd,
          payload: { name: step.name, errorMessage: validationError, durationMs }
        });
        break;
      }

      step.markSuccess();
      context.recordStepResult({
        stepId: step.id,
        stepName: step.name,
        status: ExecutionStatus.SUCCESS,
        startedAt: stepStart,
        completedAt: stepEnd,
        durationMilliseconds: durationMs,
        extractedData: { simulated: true }
      });

      await context.eventSubject.notify({
        eventId: randomUUID(),
        eventType: WorkflowEventType.STEP_COMPLETED,
        workflowId: context.workflow.id,
        stepId: step.id,
        timestamp: stepEnd,
        payload: { name: step.name, durationMs, isSimulation: true }
      });
    }

    const completedAt = IsoTimestamp.now();
    const totalDurationMilliseconds = completedAt.toEpochMilliseconds() - startedAt.toEpochMilliseconds();
    const recordedResults = context.getStepResults();

    return {
      workflowId: context.workflow.id,
      workflowName: context.workflow.name,
      status: hasFailed ? ExecutionStatus.FAILURE : ExecutionStatus.SUCCESS,
      startedAt,
      completedAt,
      totalDurationMilliseconds,
      totalSteps: steps.length,
      successfulSteps: recordedResults.filter((r) => r.status === ExecutionStatus.SUCCESS).length,
      failedSteps: recordedResults.filter((r) => r.status === ExecutionStatus.FAILURE).length,
      skippedSteps: steps.length - recordedResults.length,
      stepResults: [...recordedResults],
      extractedArtifacts: { simulationMode: true },
      errorMessage: failureErrorMessage
    };
  }

  private validateStep(step: WorkflowStep): string | undefined {
    switch (step.type) {
      case StepType.NAVIGATE:
        if (!step.inputPayload || !step.inputPayload.startsWith('http')) {
          return `Step "${step.name}" of type NAVIGATE requires a valid HTTP/HTTPS URL in inputPayload.`;
        }
        break;
      case StepType.CLICK:
      case StepType.EXTRACT:
        if (!step.targetSelector || step.targetSelector.trim().length === 0) {
          return `Step "${step.name}" of type ${step.type} requires a non-empty targetSelector.`;
        }
        break;
      case StepType.TYPE:
        if (!step.targetSelector || step.targetSelector.trim().length === 0) {
          return `Step "${step.name}" of type TYPE requires a non-empty targetSelector.`;
        }
        if (typeof step.inputPayload !== 'string') {
          return `Step "${step.name}" of type TYPE requires inputPayload string.`;
        }
        break;
      case StepType.ASSERT_TEXT:
        if (!step.targetSelector) {
          return `Step "${step.name}" of type ASSERT_TEXT requires targetSelector.`;
        }
        if (!step.inputPayload) {
          return `Step "${step.name}" of type ASSERT_TEXT requires expected text in inputPayload.`;
        }
        break;
      default:
        break;
    }
    return undefined;
  }
}
