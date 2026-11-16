import { IWorkflowObserver } from './workflow-observer.interface.js';
import { IWorkflowEvent } from '../events/workflow-event.interface.js';

/**
 * Subject interface in the Observer Design Pattern.
 * Manages the registration, deregistration, and asynchronous notification of observers.
 */
export interface IWorkflowSubject {
  attach(observer: IWorkflowObserver): void;
  detach(observer: IWorkflowObserver): void;
  notify(event: IWorkflowEvent): Promise<void>;
  getObservers(): ReadonlyArray<IWorkflowObserver>;
}
