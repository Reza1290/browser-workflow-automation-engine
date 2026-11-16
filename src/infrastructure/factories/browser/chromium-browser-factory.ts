import { chromium, BrowserType } from 'playwright';
import { PlaywrightBrowserFactory } from './playwright-browser-factory.js';

/**
 * Concrete Creator producing Chromium-based browser sessions (Google Chrome / Microsoft Edge engines).
 */
export class ChromiumBrowserFactory extends PlaywrightBrowserFactory {
  protected getBrowserType(): BrowserType {
    return chromium;
  }
}
