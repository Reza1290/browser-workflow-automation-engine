# Browser Workflow Automation Engine

> Production-grade browser workflow automation engine implementing **Strategy**, **Factory Method**, and **Observer** design patterns with TypeScript, Playwright, and Clean Code Architecture.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![Playwright](https://img.shields.io/badge/Playwright-1.50-green.svg)](https://playwright.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![ISO 8601](https://img.shields.io/badge/Standard-ISO%208601-informational.svg)](https://www.iso.org/iso-8601-date-and-time-format.html)
[![ISO/IEC 25010](https://img.shields.io/badge/Quality-ISO%2FIEC%2025010-informational.svg)](https://iso25000.com/index.php/en/iso-25000-standards/iso-25010)

---

## 1. Executive Summary

The **Browser Workflow Automation Engine** is an extensible open-source engine designed for executing complex browser interactions through declarative JSON workflows. It serves as a reference implementation of enterprise **Clean Code Architecture** combined with Gang of Four (GoF) design patterns:

1. **Strategy Pattern**: Decouples workflow step execution algorithms (`FailFast`, `RetryWithBackoff`, `DryRun`).
2. **Factory Method Pattern**: Decouples the creation of heterogeneous step handlers (`Navigate`, `Click`, `Type`, `Extract`, `Assert`, `Wait`, `Screenshot`, `Evaluate`) and browser drivers (`Chromium`, `Firefox`, `WebKit`, `Simulated`).
3. **Observer Pattern**: Provides reactive, non-blocking lifecycle telemetry (`ConsoleLogger`, `MetricsCollector`, `ArtifactScreenshot`, `JsonReporter`).

Strict standards compliance is enforced throughout:
- **ISO 8601**: Standardized UTC timestamps across all telemetry and audit logs.
- **ISO/IEC 25010**: Adherence to the international Software Quality Requirements and Evaluation (SQuaRE) model.
- **POSIX.1-2017 / ISO Exit Codes**: Predictable exit status codes for CI/CD pipelines.
- **Open Source Interoperability**: Pluggable step handlers, execution strategies, and telemetry observers.

---

## 2. Clean Architecture Overview

The codebase is strictly layered to enforce the Dependency Inversion Principle:

```
src/
├── domain/                      # Enterprise Business Rules (Entities, Value Objects, Contracts)
│   ├── browser/                 # IBrowserSession port abstraction
│   ├── context/                 # IWorkflowContext contract
│   ├── entities/                # Workflow, WorkflowStep, ExecutionResult aggregate roots
│   ├── events/                  # Domain events (IWorkflowEvent, WorkflowEventType)
│   ├── factories/               # IStepHandlerFactory & IBrowserFactory interfaces
│   ├── observers/               # IWorkflowSubject & IWorkflowObserver interfaces
│   ├── strategies/              # IWorkflowExecutionStrategy contract
│   └── value-objects/           # IsoTimestamp, ExecutionStatus, StepType
├── application/                 # Application Business Rules (Use Cases, Engine, Orchestrators)
│   ├── context/                 # DefaultWorkflowContext implementation
│   ├── engine/                  # WorkflowEngine coordinator
│   ├── observers/               # Concrete Observers (Console, Metrics, Screenshot, JSON)
│   └── strategies/              # Concrete Strategies (FailFast, RetryWithBackoff, DryRun)
├── infrastructure/              # Frameworks, Drivers, and Adapters
│   ├── factories/               # StandardStepHandlerFactory & Playwright Browser Factories
│   ├── persistence/             # FileWorkflowRepository
│   ├── playwright/              # PlaywrightBrowserSession & SimulatedBrowserSession
│   └── step-handlers/           # BaseStepHandler and 8 concrete DOM interaction handlers
└── presentation/                # Interface Adapters
    └── cli/                     # CLI Runner and POSIX Exit Codes
```

Detailed architectural diagrams and UML specifications are documented in [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

---

## 3. Design Pattern Implementations

### 3.1. Strategy Pattern (`src/application/strategies/`)
Enables dynamic swapping of step execution algorithms:
- **`FailFastExecutionStrategy`**: Halts workflow immediately upon encountering the first failure and marks remaining steps as skipped.
- **`RetryWithBackoffExecutionStrategy`**: Automatically retries failing steps up to `maxRetries` using exponential backoff:
  $$\text{delay} = \text{baseDelay} \times (\text{backoffFactor})^{\text{attempt} - 1}$$
- **`DryRunExecutionStrategy`**: Performs static semantic validation and workflow simulation without launching browser processes.

### 3.2. Factory Method Pattern (`src/infrastructure/factories/`)
Eliminates tight coupling to concrete step classes and browser engines:
- **`IStepHandlerFactory`**: Abstract creator implemented by `StandardStepHandlerFactory`. Provides `createHandler(stepType)` and allows third parties to register custom action handlers via `registerCustomHandler()`.
- **`PlaywrightBrowserFactory`**: Abstract creator implemented by `ChromiumBrowserFactory`, `FirefoxBrowserFactory`, `WebKitBrowserFactory`, and `SimulatedBrowserFactory`.

### 3.3. Observer Pattern (`src/application/observers/`)
Decouples logging, metrics, error screenshots, and auditing from core workflow execution:
- **`WorkflowEventBroadcaster`**: Subject managing observers and broadcasting events with asynchronous fault isolation.
- **`ConsoleLoggerObserver`**: Formats structured ISO 8601 timestamps and lifecycle logs to stdout without decorative emoji.
- **`MetricsCollectorObserver`**: Tracks step durations, success/failure counts, and memory usage (RSS, heap).
- **`ArtifactScreenshotObserver`**: Captures full-page failure screenshots when steps fail.
- **`JsonReporterObserver`**: Persists machine-readable ISO-compliant audit logs to disk.

For full theoretical analysis and SOLID principle mappings, see [docs/DESIGN_PATTERNS.md](./docs/DESIGN_PATTERNS.md).

---

## 4. Quick Start

### 4.1. Prerequisites
- Node.js >= 20.0.0
- npm >= 10.0.0

### 4.2. Installation
```bash
git clone <repository-url>
cd final-projects
npm install
npx playwright install chromium
```

### 4.3. Build
Compile TypeScript to production JavaScript:
```bash
npm run build
```

### 4.4. Running Tests
Execute the comprehensive Vitest test suite verifying all design patterns and integration flows:
```bash
npm test
```

---

## 5. Usage

### 5.1. Command Line Interface (CLI)
Execute workflows directly using the CLI runner:

```bash
# Execute workflow with default configuration
npm start -- --workflow examples/workflows/e-commerce-search.json

# Execute with retry-with-backoff strategy override and generate JSON report
npm start -- --workflow examples/workflows/e-commerce-search.json --strategy retry-with-backoff --report ./reports/audit.json

# Dry-run validation (no browser launched)
npm start -- --workflow examples/workflows/form-automation.json --dry-run
```

#### CLI Options Reference
| Option | Shorthand | Description | Default |
| :--- | :--- | :--- | :--- |
| `--workflow <path>` | `-w` | Path to JSON workflow definition file | **Required** |
| `--strategy <name>` | `-s` | Strategy override (`fail-fast`, `retry-with-backoff`, `dry-run`) | From workflow config |
| `--browser <name>` | `-b` | Browser driver (`chromium`, `firefox`, `webkit`, `simulated`) | `chromium` |
| `--headless <bool>` | - | Run browser in headless mode | `true` |
| `--dry-run` | - | Simulate execution without web driver | `false` |
| `--report <path>` | `-r` | File path to write ISO 8601 JSON audit report | None |
| `--help` | `-h` | Display usage instructions | - |

### 5.2. Programmatic SDK Usage
Incorporate the engine into existing Node.js / TypeScript applications:

```typescript
import {
  WorkflowEngine,
  StandardStepHandlerFactory,
  DynamicBrowserFactory,
  FileWorkflowRepository,
  StrategyRegistry,
  ConsoleLoggerObserver
} from 'browser-workflow-automation-engine';

// 1. Load workflow definition from file or JSON object
const repository = new FileWorkflowRepository();
const workflow = repository.loadFromFile('./examples/workflows/e-commerce-search.json');

// 2. Initialize composition root
const browserFactory = new DynamicBrowserFactory('chromium');
const stepHandlerFactory = new StandardStepHandlerFactory();
const strategyRegistry = new StrategyRegistry();

// 3. Instantiate WorkflowEngine
const engine = new WorkflowEngine({
  browserFactory,
  stepHandlerFactory,
  strategyRegistry,
  enableConsoleLog: true,
  jsonReportPath: './reports/output.json'
});

// 4. Execute workflow
const result = await engine.executeWorkflow(workflow);
console.log(`Execution status: ${result.status}, duration: ${result.totalDurationMilliseconds}ms`);
```

Run the included demonstration script:
```bash
npm run demo
```

---

## 6. Example Workflow Definition

Below is an example declarative workflow definition demonstrating navigation, text assertion, data extraction, script evaluation, and screenshot capture:

```json
{
  "id": "wf-ecommerce-search-002",
  "name": "E-Commerce Product Search and Extraction Workflow",
  "version": "1.0.0",
  "configuration": {
    "browserType": "chromium",
    "headless": true,
    "strategy": "retry-with-backoff",
    "maxRetries": 2,
    "backoffFactor": 2,
    "baseDelayMilliseconds": 500,
    "captureScreenshots": true,
    "screenshotDirectory": "./screenshots"
  },
  "steps": [
    {
      "id": "step-open-store",
      "name": "Open Demonstration Domain",
      "type": "NAVIGATE",
      "inputPayload": "https://example.com",
      "timeoutMilliseconds": 15000
    },
    {
      "id": "step-verify-anchor",
      "name": "Assert Documentation Link Available",
      "type": "ASSERT_TEXT",
      "targetSelector": "a",
      "inputPayload": "Learn more",
      "timeoutMilliseconds": 5000
    },
    {
      "id": "step-extract-body-text",
      "name": "Extract Explanatory Paragraph",
      "type": "EXTRACT",
      "targetSelector": "p[lang='en']",
      "options": {
        "variableName": "extractedParagraph"
      },
      "timeoutMilliseconds": 5000
    },
    {
      "id": "step-capture-proof",
      "name": "Capture Page Screenshot Proof",
      "type": "SCREENSHOT",
      "inputPayload": "./screenshots/ecommerce_demo_result.png"
    }
  ]
}
```

---

## 7. Documentation Index

- [Architecture & Sequence Diagrams](./docs/ARCHITECTURE.md)
- [Design Patterns & SOLID Principles Deep Dive](./docs/DESIGN_PATTERNS.md)
- [JSON Workflow Specification Standard](./docs/SPECIFICATION.md)
- [Open Source Interoperability & Extension Guide](./docs/OPEN_SOURCE_INTEROPERABILITY.md)
- [Contribution Guidelines](./CONTRIBUTING.md)
- [Code of Conduct](./CODE_OF_CONDUCT.md)

---

## 8. Author and License

- **Author**: Muhamad Reza Muktasib
- **Academic Context**: Politeknik Elektronika Negeri Surabaya (PENS) - D4 RPL IT B
- **License**: [MIT License](./LICENSE)
