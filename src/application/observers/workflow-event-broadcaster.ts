import { IWorkflowSubject } from '../../domain/observers/workflow-subject.interface.js';
import { IWorkflowObserver } from '../../domain/observers/workflow-observer.interface.js';
import { IWorkflowEvent } from '../../domain/events/workflow-event.interface.js';

/**
 * Concrete Subject in the Observer Design Pattern.
 * Manages observers and delivers events asynchronously with error isolation.
 */
export class WorkflowEventBroadcaster implements IWorkflowSubject {
  private readonly observers: Set<IWorkflowObserver>;

  constructor(initialObservers: IWorkflowObserver[] = []) {
    this.observers = new Set<IWorkflowObserver>(initialObservers);
  }

  /**
   * Registers a new observer to receive future events.
   *
   * @param observer - Observer implementation to attach.
   */
  public attach(observer: IWorkflowObserver): void {
    this.observers.add(observer);
  }

  /**
   * Removes an existing observer from receiving future events.
   *
   * @param observer - Observer implementation to detach.
   */
  public detach(observer: IWorkflowObserver): void {
    this.observers.delete(observer);
  }

  /**
   * Broadcasts a domain event to all registered observers.
   * Catches and isolates observer errors to prevent notification pipeline disruptions.
   *
   * @param event - The event instance to broadcast.
   */
  public async notify(event: IWorkflowEvent): Promise<void> {
    const notificationPromises = Array.from(this.observers).map(async (observer) => {
      try {
        await observer.update(event);
      } catch (error: unknown) {
        const errorDetail = error instanceof Error ? error.message : String(error);
        process.stderr.write(
          `[ObserverNotificationError] Observer "${observer.getName()}" failed handling event "${event.eventType}": ${errorDetail}\n`
        );
      }
    });

    await Promise.all(notificationPromises);
  }

  /**
   * Returns a read-only array of all currently registered observers.
   *
   * @returns Read-only list of observers.
   */
  public getObservers(): ReadonlyArray<IWorkflowObserver> {
    return Array.from(this.observers);
  }
}
