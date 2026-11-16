import { BrowserType as PlaywrightBrowserType, LaunchOptions } from 'playwright';
import { IBrowserFactory, BrowserOptions } from '../../../domain/factories/browser-factory.interface.js';
import { IBrowserSession } from '../../../domain/browser/browser-session.interface.js';
import { PlaywrightBrowserSession } from '../../playwright/playwright-browser-session.js';

/**
 * Abstract Creator in the Factory Method Pattern.
 * Defines the factory method signature for initializing browser sessions.
 */
export abstract class PlaywrightBrowserFactory implements IBrowserFactory {
  /**
   * Factory Method to be implemented by concrete browser creators.
   *
   * @returns Concrete Playwright BrowserType driver (Chromium, Firefox, or WebKit).
   */
  protected abstract getBrowserType(): PlaywrightBrowserType;

  /**
   * Constructs and configures an active IBrowserSession.
   *
   * @param options - Viewport, headless, and timing options.
   * @returns Configured PlaywrightBrowserSession.
   */
  public async createBrowserSession(options: BrowserOptions): Promise<IBrowserSession> {
    const browserType = this.getBrowserType();

    const launchConfig: LaunchOptions = {
      headless: options.headless,
      slowMo: options.slowMoMilliseconds
    };

    const browser = await browserType.launch(launchConfig);
    const context = await browser.newContext({
      viewport: {
        width: options.viewportWidth,
        height: options.viewportHeight
      }
    });

    const page = await context.newPage();
    return new PlaywrightBrowserSession(browser, context, page);
  }
}
