import { firefox, BrowserType } from 'playwright';
import { PlaywrightBrowserFactory } from './playwright-browser-factory.js';

/**
 * Concrete Creator producing Mozilla Firefox browser sessions.
 */
export class FirefoxBrowserFactory extends PlaywrightBrowserFactory {
  protected getBrowserType(): BrowserType {
    return firefox;
  }
}
