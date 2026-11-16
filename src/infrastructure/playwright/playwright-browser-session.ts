import { Browser, BrowserContext, Page } from 'playwright';
import { IBrowserSession } from '../../domain/browser/browser-session.interface.js';

/**
 * Concrete implementation of IBrowserSession wrapping active Playwright browser, context, and page instances.
 */
export class PlaywrightBrowserSession implements IBrowserSession {
  private readonly browser: Browser;
  private readonly context: BrowserContext;
  private readonly page: Page;

  constructor(browser: Browser, context: BrowserContext, page: Page) {
    this.browser = browser;
    this.context = context;
    this.page = page;
  }

  public isSimulated(): boolean {
    return false;
  }

  public async navigate(url: string, timeoutMs: number = 30000): Promise<void> {
    await this.page.goto(url, {
      timeout: timeoutMs,
      waitUntil: 'domcontentloaded'
    });
  }

  public async click(selector: string, timeoutMs: number = 10000): Promise<void> {
    await this.page.waitForSelector(selector, { timeout: timeoutMs, state: 'visible' });
    await this.page.click(selector, { timeout: timeoutMs });
  }

  public async type(selector: string, text: string, timeoutMs: number = 10000): Promise<void> {
    await this.page.waitForSelector(selector, { timeout: timeoutMs, state: 'visible' });
    await this.page.fill(selector, text, { timeout: timeoutMs });
  }

  public async extractText(selector: string, timeoutMs: number = 10000): Promise<string> {
    await this.page.waitForSelector(selector, { timeout: timeoutMs, state: 'attached' });
    const textContent = await this.page.textContent(selector, { timeout: timeoutMs });
    return textContent ? textContent.trim() : '';
  }

  public async extractAttribute(selector: string, attribute: string, timeoutMs: number = 10000): Promise<string | null> {
    await this.page.waitForSelector(selector, { timeout: timeoutMs, state: 'attached' });
    return await this.page.getAttribute(selector, attribute, { timeout: timeoutMs });
  }

  public async waitForSelector(selector: string, timeoutMs: number = 10000): Promise<void> {
    await this.page.waitForSelector(selector, { timeout: timeoutMs });
  }

  public async waitForTimeout(durationMs: number): Promise<void> {
    await this.page.waitForTimeout(durationMs);
  }

  public async takeScreenshot(outputPath: string, fullPage: boolean = true): Promise<string> {
    await this.page.screenshot({ path: outputPath, fullPage });
    return outputPath;
  }

  public async evaluateScript<T = unknown>(script: string): Promise<T> {
    return (await this.page.evaluate(script)) as T;
  }

  public async close(): Promise<void> {
    try {
      await this.page.close();
      await this.context.close();
      await this.browser.close();
    } catch {
      // Browser closure error intentionally swallowed during shutdown teardown
    }
  }

  public getRawPage(): Page {
    return this.page;
  }
}
