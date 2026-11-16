import { IBrowserSession } from '../browser/browser-session.interface.js';

/**
 * Options used to initialize a browser instance.
 */
export interface BrowserOptions {
  headless: boolean;
  viewportWidth: number;
  viewportHeight: number;
  slowMoMilliseconds: number;
}

/**
 * Factory Method contract for instantiating browser automation sessions.
 */
export interface IBrowserFactory {
  createBrowserSession(options: BrowserOptions): Promise<IBrowserSession>;
}
