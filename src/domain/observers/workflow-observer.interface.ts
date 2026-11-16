import { IWorkflowEvent } from '../events/workflow-event.interface.js';

/**
 * Observer interface in the Observer Design Pattern.
 * Receives lifecycle notifications and telemetry events from the workflow subject.
 */
export interface IWorkflowObserver {
  /**
   * Unique descriptive name identifying the observer.
   */
  getName(): string;

  /**
   * Callback invoked whenever a domain event is broadcasted by the workflow subject.
   *
   * @param event - The emitted domain event.
   */
  update(event: IWorkflowEvent): Promise<void> | void;
}
