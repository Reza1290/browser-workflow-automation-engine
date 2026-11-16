import { IBrowserSession } from '../../domain/browser/browser-session.interface.js';

/**
 * In-memory simulated browser session for testing and dry-run executions without native browser binary overhead.
 */
export class SimulatedBrowserSession implements IBrowserSession {
  private readonly memoryStore: Map<string, string> = new Map();
  private isClosed: boolean = false;

  public isSimulated(): boolean {
    return true;
  }

  public async navigate(url: string): Promise<void> {
    this.ensureOpen();
    this.memoryStore.set('current_url', url);
  }

  public async click(selector: string): Promise<void> {
    this.ensureOpen();
    this.memoryStore.set('last_clicked', selector);
  }

  public async type(selector: string, text: string): Promise<void> {
    this.ensureOpen();
    this.memoryStore.set(`input_${selector}`, text);
  }

  public async extractText(selector: string): Promise<string> {
    this.ensureOpen();
    return this.memoryStore.get(`input_${selector}`) ?? `Simulated content for ${selector}`;
  }

  public async extractAttribute(selector: string, attribute: string): Promise<string | null> {
    this.ensureOpen();
    return `simulated-${attribute}-for-${selector}`;
  }

  public async waitForSelector(): Promise<void> {
    this.ensureOpen();
  }

  public async waitForTimeout(): Promise<void> {
    this.ensureOpen();
  }

  public async takeScreenshot(outputPath: string): Promise<string> {
    this.ensureOpen();
    return outputPath;
  }

  public async evaluateScript<T = unknown>(): Promise<T> {
    this.ensureOpen();
    return true as unknown as T;
  }

  public async close(): Promise<void> {
    this.isClosed = true;
  }

  private ensureOpen(): void {
    if (this.isClosed) {
      throw new Error('Simulated browser session has already been closed.');
    }
  }
}
