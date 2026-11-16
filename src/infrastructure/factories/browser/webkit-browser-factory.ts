import { webkit, BrowserType } from 'playwright';
import { PlaywrightBrowserFactory } from './playwright-browser-factory.js';

/**
 * Concrete Creator producing Apple WebKit browser sessions (Safari engine).
 */
export class WebKitBrowserFactory extends PlaywrightBrowserFactory {
  protected getBrowserType(): BrowserType {
    return webkit;
  }
}
