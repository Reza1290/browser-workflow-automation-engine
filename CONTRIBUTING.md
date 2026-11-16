# Contributing Guidelines

Thank you for your interest in contributing to the Browser Workflow Automation Engine. This project is dedicated to providing high-reliability, enterprise-grade workflow automation adhering to Clean Code Architecture, strict design pattern implementations, and international software standards.

## Code Standards and Engineering Principles

### Clean Code Architecture
All code must adhere to clean, layered architectural boundaries:
- **Domain Layer (`src/domain/`)**: Pure business logic, entities, value objects, and abstraction contracts. Must never import from external frameworks, Playwright, or infrastructure layers.
- **Application Layer (`src/application/`)**: Use cases, workflow orchestrators, strategy algorithms, and observer implementations.
- **Infrastructure Layer (`src/infrastructure/`)**: Browser adapters (Playwright), file system repositories, concrete step handlers, and dynamic creators.
- **Presentation Layer (`src/presentation/`)**: CLI interfaces, command parsers, and composition roots.

### Professional Naming and Comment Conventions
- **Explicit and Descriptive Naming**: Variable and method names must unambiguously reflect their domain purpose. Never use single-letter variables (except standard loop indices) or vague names (e.g. `data`, `obj`, `temp`).
- **No Decorative Icons or Slang**: Code comments, commit messages, and log identifiers must not contain emojis or informal abbreviations. Keep language formal, objective, and clear.
- **Strict JSDoc Standards**: Every public class, method, and interface must feature a descriptive JSDoc block detailing its purpose, `@param`, `@returns`, and possible `@throws`.

### International Standards Compliance
- **ISO 8601**: All temporal references, timestamps in logs, and serialized events must strictly adhere to the ISO 8601 UTC standard (`YYYY-MM-DDTHH:mm:ss.sssZ`).
- **ISO/IEC 25010**: Contributions must respect software quality requirements: Functional Suitability, Performance Efficiency, Compatibility, Usability, Reliability, Security, Maintainability, and Portability.
- **POSIX.1-2017 / ISO Exit Codes**: CLI commands must return standardized exit codes (`0` for success, non-zero for specific fault classes).

## Development Workflow

### Prerequisites
- Node.js >= 20.0.0
- npm >= 10.0.0
- Git

### Initial Setup
```bash
git clone <repository-url>
cd final-projects
npm install
npx playwright install chromium
```

### Running Tests
All contributions must pass all unit and integration tests before review:
```bash
# Run all tests
npm test

# Run unit tests only
npm run test:unit

# Run integration tests only
npm run test:integration
```

### Git Commit Conventions
Follow the Conventional Commits specification:
- `feat(...)`: A new feature
- `fix(...)`: A bug fix
- `refactor(...)`: Code refactoring without behavior change
- `test(...)`: Adding or updating tests
- `docs(...)`: Documentation updates
- `chore(...)`: Dependency updates or build tooling adjustments

Example:
`feat(strategy): add parallel step execution strategy`
