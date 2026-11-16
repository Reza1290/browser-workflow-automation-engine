import { IBrowserFactory, BrowserOptions } from '../../../domain/factories/browser-factory.interface.js';
import { IBrowserSession } from '../../../domain/browser/browser-session.interface.js';
import { ChromiumBrowserFactory } from './chromium-browser-factory.js';
import { FirefoxBrowserFactory } from './firefox-browser-factory.js';
import { WebKitBrowserFactory } from './webkit-browser-factory.js';
import { SimulatedBrowserFactory } from './simulated-browser-factory.js';

/**
 * Dispatcher factory resolving appropriate browser factory based on configuration.
 */
export class DynamicBrowserFactory implements IBrowserFactory {
  private readonly defaultBrowserType: string;

  constructor(defaultBrowserType: string = 'chromium') {
    this.defaultBrowserType = defaultBrowserType;
  }

  public async createBrowserSession(options: BrowserOptions): Promise<IBrowserSession> {
    const factory = this.resolveFactory(this.defaultBrowserType);
    return await factory.createBrowserSession(options);
  }

  public resolveFactory(browserType: string): IBrowserFactory {
    switch (browserType.toLowerCase()) {
      case 'chromium':
      case 'chrome':
        return new ChromiumBrowserFactory();
      case 'firefox':
        return new FirefoxBrowserFactory();
      case 'webkit':
      case 'safari':
        return new WebKitBrowserFactory();
      case 'simulated':
      case 'mock':
        return new SimulatedBrowserFactory();
      default:
        return new ChromiumBrowserFactory();
    }
  }
}
