import { BrowserType as PlaywrightBrowserType, LaunchOptions, Browser } from 'playwright';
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
   * Hook method allowing concrete browser factories to supply driver-specific launch parameters.
   *
   * @returns Array of command-line launch flags.
   */
  protected getLaunchArgs(): string[] {
    return ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'];
  }

  /**
   * Hook method for launching the browser with resilience fallback.
   */
  protected async launchBrowser(browserType: PlaywrightBrowserType, config: LaunchOptions): Promise<Browser> {
    return await browserType.launch(config);
  }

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
      slowMo: options.slowMoMilliseconds,
      args: this.getLaunchArgs()
    };

    const browser = await this.launchBrowser(browserType, launchConfig);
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
