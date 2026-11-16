import { chromium, BrowserType, LaunchOptions, Browser } from 'playwright';
import { PlaywrightBrowserFactory } from './playwright-browser-factory.js';

/**
 * Concrete Creator producing Chromium-based browser sessions.
 * Implements fallback mechanisms for Windows and sandboxed container environments.
 */
export class ChromiumBrowserFactory extends PlaywrightBrowserFactory {
  protected getBrowserType(): BrowserType {
    return chromium;
  }

  protected override async launchBrowser(browserType: BrowserType, config: LaunchOptions): Promise<Browser> {
    try {
      return await browserType.launch(config);
    } catch {
      // Fallback 1: Try installed Google Chrome channel
      try {
        return await browserType.launch({ ...config, channel: 'chrome' });
      } catch {
        // Fallback 2: Try Microsoft Edge channel (standard on Windows)
        return await browserType.launch({ ...config, channel: 'msedge' });
      }
    }
  }
}
