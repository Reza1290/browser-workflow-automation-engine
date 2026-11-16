# System Architecture Documentation

## 1. Architectural Overview

The Browser Workflow Automation Engine is built on the principles of **Clean Architecture** (Robert C. Martin) and **Hexagonal Architecture** (Alistair Cockburn). The design enforces a strict unidirectional dependency rule: inner layers declare domain business logic and abstract contracts, while outer layers provide framework-specific implementations and infrastructure adapters.

```mermaid
graph TD
    subgraph Presentation_Layer ["Presentation Layer"]
        CLI["CLI Runner (cli-runner.ts)"]
        ExitCodes["Exit Codes (ISO / POSIX)"]
    end

    subgraph Application_Layer ["Application Layer"]
        Engine["WorkflowEngine"]
        Broadcaster["WorkflowEventBroadcaster"]
        Context["DefaultWorkflowContext"]
        Strategies["Concrete Strategies (FailFast, Retry, DryRun)"]
        Observers["Concrete Observers (Logger, Metrics, Screenshot, Json)"]
    end

    subgraph Domain_Layer ["Domain Layer (Core Entities & Abstractions)"]
        Entities["Workflow & WorkflowStep Entities"]
        StratInterface["IWorkflowExecutionStrategy"]
        FactoryInterface["IStepHandlerFactory & IBrowserFactory"]
        ObserverInterface["IWorkflowSubject & IWorkflowObserver"]
        SessionInterface["IBrowserSession"]
    end

    subgraph Infrastructure_Layer ["Infrastructure Layer"]
        PlaywrightAdapter["PlaywrightBrowserSession & SimulatedBrowserSession"]
        BrowserFactories["Chromium, Firefox, WebKit, Simulated Factories"]
        StepHandlers["Navigate, Click, Type, Extract, Assert, Wait, Screenshot"]
        Repo["FileWorkflowRepository"]
    end

    Presentation_Layer --> Application_Layer
    Application_Layer --> Domain_Layer
    Infrastructure_Layer --> Domain_Layer
    Application_Layer --> Infrastructure_Layer
```

---

## 2. Design Pattern Implementations

### 2.1. Strategy Design Pattern

#### Problem Statement
Different automation scenarios require different execution behaviors. For example:
- Testing pipelines require halting immediately upon the first failure (**Fail-Fast**).
- Flaky distributed networks require automated retries with exponential backoff (**Retry-With-Backoff**).
- CI/CD validation pipelines require syntax and dependency validation without launching heavy browser binaries (**Dry-Run**).

#### Solution Architecture
The engine abstracts execution algorithms behind the `IWorkflowExecutionStrategy` domain interface. The context receives the strategy dynamically at runtime without modifying workflow orchestration.

```mermaid
classDiagram
    class IWorkflowExecutionStrategy {
        <<interface>>
        +getName() string
        +execute(context, steps) Promise~WorkflowExecutionResult~
    }

    class FailFastExecutionStrategy {
        +getName() string
        +execute(context, steps) Promise~WorkflowExecutionResult~
    }

    class RetryWithBackoffExecutionStrategy {
        -maxRetries: number
        -backoffFactor: number
        -baseDelayMilliseconds: number
        +getName() string
        +execute(context, steps) Promise~WorkflowExecutionResult~
    }

    class DryRunExecutionStrategy {
        +getName() string
        +execute(context, steps) Promise~WorkflowExecutionResult~
        -validateStep(step) string
    }

    class StrategyRegistry {
        -strategies: Map~string, IWorkflowExecutionStrategy~
        +registerStrategy(strategy) void
        +resolveStrategy(name) IWorkflowExecutionStrategy
    }

    class WorkflowEngine {
        -strategyRegistry: StrategyRegistry
        +executeWorkflow(workflow) Promise~WorkflowExecutionResult~
    }

    IWorkflowExecutionStrategy <|.. FailFastExecutionStrategy
    IWorkflowExecutionStrategy <|.. RetryWithBackoffExecutionStrategy
    IWorkflowExecutionStrategy <|.. DryRunExecutionStrategy
    StrategyRegistry o-- IWorkflowExecutionStrategy
    WorkflowEngine --> StrategyRegistry
```

---

### 2.2. Factory Method Design Pattern

#### Problem Statement
A browser workflow consists of diverse, heterogeneous actions (URL navigation, text input, button clicks, DOM extraction, JavaScript evaluation, visual assertion). Hardcoding constructor instantiations violates the Open-Closed Principle (OCP) and prevents third-party open-source developers from extending the engine with custom action handlers or browser drivers.

#### Solution Architecture
The engine applies the **Factory Method Pattern** at two distinct levels:
1. **Step Handler Factory**: An abstract creator `IStepHandlerFactory` delegating instantiation to `StandardStepHandlerFactory`, with dynamic registration hooks for custom user handlers.
2. **Browser Engine Factory**: An abstract creator `PlaywrightBrowserFactory` with concrete subclass creators for Chromium, Firefox, WebKit, and Simulated headless drivers.

```mermaid
classDiagram
    class IStepHandler {
        <<interface>>
        +execute(step, context) Promise~StepExecutionResult~
    }

    class BaseStepHandler {
        <<abstract>>
        #executeInternal(step, context)* Promise~unknown~
        +execute(step, context) Promise~StepExecutionResult~
    }

    class NavigateStepHandler {
        #executeInternal(step, context) Promise~string~
    }

    class ClickStepHandler {
        #executeInternal(step, context) Promise~string~
    }

    class TypeStepHandler {
        #executeInternal(step, context) Promise~string~
    }

    class ExtractStepHandler {
        #executeInternal(step, context) Promise~string~
    }

    class IStepHandlerFactory {
        <<interface>>
        +createHandler(stepType) IStepHandler
    }

    class StandardStepHandlerFactory {
        -customHandlers: Map
        +createHandler(stepType) IStepHandler
        +registerCustomHandler(type, creator) void
    }

    IStepHandler <|.. BaseStepHandler
    BaseStepHandler <|-- NavigateStepHandler
    BaseStepHandler <|-- ClickStepHandler
    BaseStepHandler <|-- TypeStepHandler
    BaseStepHandler <|-- ExtractStepHandler
    IStepHandlerFactory <|.. StandardStepHandlerFactory
    StandardStepHandlerFactory ..> IStepHandler : creates
```

---

### 2.3. Observer Design Pattern

#### Problem Statement
Execution telemetry, logging, metrics calculation, JSON reporting, and visual failure screenshots must remain completely decoupled from the workflow execution pipeline. The core engine should have zero awareness of whether output is destined for stdout, an OpenTelemetry collector, an audit log, or disk storage.

#### Solution Architecture
The engine establishes a Subject-Observer relationship:
- `IWorkflowSubject` (`WorkflowEventBroadcaster`) maintains subscribers and delivers events asynchronously with strict error boundary isolation.
- `IWorkflowObserver` defines the standardized subscriber contract.
- Specialized observers subscribe to lifecycle events (`WORKFLOW_STARTED`, `STEP_STARTED`, `STEP_COMPLETED`, `STEP_FAILED`, `STEP_RETRIED`, `WORKFLOW_COMPLETED`).

```mermaid
classDiagram
    class IWorkflowEvent {
        <<interface>>
        +eventId: string
        +eventType: WorkflowEventType
        +workflowId: string
        +stepId?: string
        +timestamp: IsoTimestamp
        +payload: unknown
    }

    class IWorkflowObserver {
        <<interface>>
        +getName() string
        +update(event) Promise~void~
    }

    class IWorkflowSubject {
        <<interface>>
        +attach(observer) void
        +detach(observer) void
        +notify(event) Promise~void~
    }

    class WorkflowEventBroadcaster {
        -observers: Set~IWorkflowObserver~
        +attach(observer) void
        +detach(observer) void
        +notify(event) Promise~void~
    }

    class ConsoleLoggerObserver {
        +update(event) void
    }

    class MetricsCollectorObserver {
        -stepDurations: number[]
        +update(event) void
        +generateReport() PerformanceMetricsReport
    }

    class ArtifactScreenshotObserver {
        -browserSession: IBrowserSession
        -outputDirectory: string
        +update(event) Promise~void~
    }

    class JsonReporterObserver {
        -targetFilePath: string
        +update(event) void
    }

    IWorkflowSubject <|.. WorkflowEventBroadcaster
    IWorkflowObserver <|.. ConsoleLoggerObserver
    IWorkflowObserver <|.. MetricsCollectorObserver
    IWorkflowObserver <|.. ArtifactScreenshotObserver
    IWorkflowObserver <|.. JsonReporterObserver
    WorkflowEventBroadcaster o-- IWorkflowObserver
    WorkflowEventBroadcaster ..> IWorkflowEvent : broadcasts
```

---

## 3. Workflow Execution Sequence

The sequence diagram below illustrates the end-to-end execution flow of a workflow incorporating the Strategy, Factory Method, and Observer patterns:

```mermaid
sequenceDiagram
    autonumber
    actor User as Client / CLI
    participant Engine as WorkflowEngine
    participant BrowserFact as DynamicBrowserFactory
    participant Broadcaster as WorkflowEventBroadcaster
    participant Observers as Observers (Logger, Metrics, Screenshot)
    participant Strategy as FailFastExecutionStrategy
    participant StepFact as StandardStepHandlerFactory
    participant Handler as ConcreteStepHandler
    participant Browser as PlaywrightBrowserSession

    User->>Engine: executeWorkflow(workflow)
    Engine->>Broadcaster: notify(WORKFLOW_STARTED)
    Broadcaster->>Observers: update(event)
    Engine->>BrowserFact: createBrowserSession(options)
    BrowserFact-->>Engine: browserSession
    Engine->>Strategy: execute(context, steps)
    
    loop For each step in workflow
        Strategy->>StepFact: createHandler(step.type)
        StepFact-->>Strategy: handlerInstance
        Strategy->>Handler: execute(step, context)
        Handler->>Broadcaster: notify(STEP_STARTED)
        Broadcaster->>Observers: update(event)
        Handler->>Browser: click() / type() / navigate()
        Browser-->>Handler: completion
        Handler->>Broadcaster: notify(STEP_COMPLETED)
        Broadcaster->>Observers: update(event)
        Handler-->>Strategy: stepExecutionResult
    end

    Strategy-->>Engine: workflowExecutionResult
    Engine->>Broadcaster: notify(WORKFLOW_COMPLETED)
    Broadcaster->>Observers: update(event)
    Engine->>Browser: close()
    Engine-->>User: workflowExecutionResult
```

---

## 4. International Standards (ISO) Alignment

### 4.1. ISO 8601 (Representation of Dates and Times)
All time-series telemetry, audit files, and console logs strictly format UTC timestamps in accordance with ISO 8601:
```
YYYY-MM-DDTHH:mm:ss.sssZ (e.g., 2026-11-16T11:30:39.436Z)
```
Enforced programmatically by the `IsoTimestamp` Value Object.

### 4.2. ISO/IEC 25010:2011 (Systems and Software Quality Requirements)
The architecture addresses the key quality characteristics defined in the ISO/IEC 25010 model:
- **Maintainability**: Layered clean separation with zero circular dependencies. High testability through mockable interfaces.
- **Reliability**: Fault isolation in `WorkflowEventBroadcaster` prevents failing observers from crashing automation. Retries managed via `RetryWithBackoffExecutionStrategy`.
- **Portability**: Agnostic driver abstractions (`IBrowserSession`) allowing execution on Chromium, Firefox, WebKit, or in-memory simulation environments.
- **Performance Efficiency**: Benchmarked memory footprint and minimal overhead through non-blocking event dispatch.

### 4.3. POSIX.1-2017 / ISO/IEC 9945 Exit Codes
The CLI runner returns standard exit status codes:
- `0`: Success (`ExitCode.SUCCESS`)
- `1`: General Execution Failure (`ExitCode.EXECUTION_FAILURE`)
- `2`: Validation Error (`ExitCode.VALIDATION_FAILURE`)
- `3`: Configuration Error (`ExitCode.CONFIGURATION_ERROR`)
- `4`: File Not Found (`ExitCode.FILE_NOT_FOUND`)
