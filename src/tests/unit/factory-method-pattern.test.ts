import { describe, it, expect } from 'vitest';
import { StandardStepHandlerFactory } from '../../infrastructure/factories/steps/standard-step-handler-factory.js';
import { StepType } from '../../domain/value-objects/step-type.vo.js';
import { NavigateStepHandler } from '../../infrastructure/step-handlers/navigate-step-handler.js';
import { ClickStepHandler } from '../../infrastructure/step-handlers/click-step-handler.js';
import { TypeStepHandler } from '../../infrastructure/step-handlers/type-step-handler.js';
import { ExtractStepHandler } from '../../infrastructure/step-handlers/extract-step-handler.js';
import { WaitStepHandler } from '../../infrastructure/step-handlers/wait-step-handler.js';
import { ScreenshotStepHandler } from '../../infrastructure/step-handlers/screenshot-step-handler.js';
import { AssertStepHandler } from '../../infrastructure/step-handlers/assert-step-handler.js';
import { EvaluateStepHandler } from '../../infrastructure/step-handlers/evaluate-step-handler.js';
import { IStepHandler } from '../../domain/factories/step-handler-factory.interface.js';
import { DynamicBrowserFactory } from '../../infrastructure/factories/browser/dynamic-browser-factory.js';
import { ChromiumBrowserFactory } from '../../infrastructure/factories/browser/chromium-browser-factory.js';
import { FirefoxBrowserFactory } from '../../infrastructure/factories/browser/firefox-browser-factory.js';
import { WebKitBrowserFactory } from '../../infrastructure/factories/browser/webkit-browser-factory.js';
import { SimulatedBrowserFactory } from '../../infrastructure/factories/browser/simulated-browser-factory.js';

describe('Factory Method Design Pattern Tests', () => {
  describe('StandardStepHandlerFactory', () => {
    const factory = new StandardStepHandlerFactory();

    it('should create NavigateStepHandler for StepType.NAVIGATE', () => {
      const handler = factory.createHandler(StepType.NAVIGATE);
      expect(handler).toBeInstanceOf(NavigateStepHandler);
    });

    it('should create ClickStepHandler for StepType.CLICK', () => {
      const handler = factory.createHandler(StepType.CLICK);
      expect(handler).toBeInstanceOf(ClickStepHandler);
    });

    it('should create TypeStepHandler for StepType.TYPE', () => {
      const handler = factory.createHandler(StepType.TYPE);
      expect(handler).toBeInstanceOf(TypeStepHandler);
    });

    it('should create ExtractStepHandler for StepType.EXTRACT', () => {
      const handler = factory.createHandler(StepType.EXTRACT);
      expect(handler).toBeInstanceOf(ExtractStepHandler);
    });

    it('should create WaitStepHandler for StepType.WAIT', () => {
      const handler = factory.createHandler(StepType.WAIT);
      expect(handler).toBeInstanceOf(WaitStepHandler);
    });

    it('should create ScreenshotStepHandler for StepType.SCREENSHOT', () => {
      const handler = factory.createHandler(StepType.SCREENSHOT);
      expect(handler).toBeInstanceOf(ScreenshotStepHandler);
    });

    it('should create AssertStepHandler for StepType.ASSERT_TEXT', () => {
      const handler = factory.createHandler(StepType.ASSERT_TEXT);
      expect(handler).toBeInstanceOf(AssertStepHandler);
    });

    it('should create EvaluateStepHandler for StepType.EVALUATE_SCRIPT', () => {
      const handler = factory.createHandler(StepType.EVALUATE_SCRIPT);
      expect(handler).toBeInstanceOf(EvaluateStepHandler);
    });

    it('should support open-source extensibility via custom handler registration', () => {
      const extensibleFactory = new StandardStepHandlerFactory();
      class CustomDatabaseLogHandler implements IStepHandler {
        public async execute() {
          return {
            stepId: 'custom-step',
            stepName: 'Custom Step',
            status: 'SUCCESS' as any,
            startedAt: {} as any,
            completedAt: {} as any,
            durationMilliseconds: 10
          };
        }
      }

      extensibleFactory.registerCustomHandler('CUSTOM_DB_LOG', () => new CustomDatabaseLogHandler());
      const customHandler = extensibleFactory.createHandler('CUSTOM_DB_LOG' as StepType);
      expect(customHandler).toBeInstanceOf(CustomDatabaseLogHandler);
    });
  });

  describe('DynamicBrowserFactory', () => {
    const factory = new DynamicBrowserFactory();

    it('should resolve ChromiumBrowserFactory for "chromium" and "chrome"', () => {
      expect(factory.resolveFactory('chromium')).toBeInstanceOf(ChromiumBrowserFactory);
      expect(factory.resolveFactory('chrome')).toBeInstanceOf(ChromiumBrowserFactory);
    });

    it('should resolve FirefoxBrowserFactory for "firefox"', () => {
      expect(factory.resolveFactory('firefox')).toBeInstanceOf(FirefoxBrowserFactory);
    });

    it('should resolve WebKitBrowserFactory for "webkit" and "safari"', () => {
      expect(factory.resolveFactory('webkit')).toBeInstanceOf(WebKitBrowserFactory);
      expect(factory.resolveFactory('safari')).toBeInstanceOf(WebKitBrowserFactory);
    });

    it('should resolve SimulatedBrowserFactory for "simulated" and "mock"', () => {
      expect(factory.resolveFactory('simulated')).toBeInstanceOf(SimulatedBrowserFactory);
      expect(factory.resolveFactory('mock')).toBeInstanceOf(SimulatedBrowserFactory);
    });
  });
});
