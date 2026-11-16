import { IBrowserFactory } from '../../../domain/factories/browser-factory.interface.js';
import { IBrowserSession } from '../../../domain/browser/browser-session.interface.js';
import { SimulatedBrowserSession } from '../../playwright/simulated-browser-session.js';

/**
 * Concrete Creator producing in-memory simulated browser sessions.
 * Ideal for unit testing, dry-runs, and environments without graphical display drivers.
 */
export class SimulatedBrowserFactory implements IBrowserFactory {
  public async createBrowserSession(): Promise<IBrowserSession> {
    return new SimulatedBrowserSession();
  }
}
