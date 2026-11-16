/**
 * Port interface for browser automation drivers, abstracting Playwright or simulated drivers.
 */
export interface IBrowserSession {
  navigate(url: string, timeoutMs?: number): Promise<void>;
  click(selector: string, timeoutMs?: number): Promise<void>;
  type(selector: string, text: string, timeoutMs?: number): Promise<void>;
  extractText(selector: string, timeoutMs?: number): Promise<string>;
  extractAttribute(selector: string, attribute: string, timeoutMs?: number): Promise<string | null>;
  waitForSelector(selector: string, timeoutMs?: number): Promise<void>;
  waitForTimeout(durationMs: number): Promise<void>;
  takeScreenshot(outputPath: string, fullPage?: boolean): Promise<string>;
  evaluateScript<T = unknown>(script: string): Promise<T>;
  close(): Promise<void>;
  isSimulated(): boolean;
}
