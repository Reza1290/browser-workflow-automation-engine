# Workflow Definition Specification

This document details the declarative JSON specification format supported by the Browser Workflow Automation Engine.

---

## 1. Top-Level Workflow Schema

A workflow specification is represented as a JSON object with the following structure:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "id": "string (required, unique identifier)",
  "name": "string (required, human-readable name)",
  "description": "string (optional)",
  "version": "string (optional, SemVer format, default: 1.0.0)",
  "configuration": {
    "browserType": "chromium | firefox | webkit (default: chromium)",
    "headless": "boolean (default: true)",
    "viewportWidth": "number (default: 1280)",
    "viewportHeight": "number (default: 720)",
    "slowMoMilliseconds": "number (default: 0)",
    "strategy": "fail-fast | retry-with-backoff | dry-run (default: fail-fast)",
    "maxRetries": "number (default: 3)",
    "backoffFactor": "number (default: 2)",
    "baseDelayMilliseconds": "number (default: 500)",
    "captureScreenshots": "boolean (default: true)",
    "screenshotDirectory": "string (default: ./screenshots)"
  },
  "steps": [
    {
      "id": "string (required, unique step identifier)",
      "name": "string (required, descriptive name)",
      "type": "NAVIGATE | CLICK | TYPE | EXTRACT | WAIT | SCREENSHOT | ASSERT_TEXT | EVALUATE_SCRIPT",
      "targetSelector": "string (CSS/XPath selector)",
      "inputPayload": "string (URL, input text, assertion target, or JS script)",
      "timeoutMilliseconds": "number (default: 10000)",
      "options": {
        "variableName": "string (stores extracted data in context)",
        "attributeName": "string (specifies HTML attribute to extract)",
        "exactMatch": "boolean (enforces exact equality for assertions)",
        "fullPage": "boolean (captures full-page screenshots)"
      }
    }
  ]
}
```

---

## 2. Step Types Reference

| Step Type | Required Fields | Optional Fields | Description |
| :--- | :--- | :--- | :--- |
| `NAVIGATE` | `inputPayload` (URL) | `timeoutMilliseconds` | Navigates the browser page to the specified URL. Supports variable interpolation (`{{varName}}`). |
| `CLICK` | `targetSelector` | `timeoutMilliseconds` | Clicks the DOM element matching the selector. |
| `TYPE` | `targetSelector`, `inputPayload` | `timeoutMilliseconds` | Fills input/textarea elements. Supports variable interpolation (`{{varName}}`). |
| `EXTRACT` | `targetSelector` | `options.variableName`, `options.attributeName` | Extracts text content or attribute value from an element and saves it to workflow context. |
| `WAIT` | None | `targetSelector`, `options.durationMs`, `inputPayload` | Waits for a selector to appear or pauses execution for a specified duration in milliseconds. |
| `SCREENSHOT` | None | `inputPayload` (file path), `options.fullPage` | Captures a PNG screenshot of the current page. |
| `ASSERT_TEXT` | `targetSelector`, `inputPayload` | `options.exactMatch` | Asserts that element text contains or exactly matches the expected text. |
| `EVALUATE_SCRIPT`| `inputPayload` (JS code) | `options.variableName` | Evaluates JavaScript expression in page context and saves result to context. |

---

## 3. Variable Interpolation Syntax

Steps support dynamic variable interpolation using double curly brackets `{{variableName}}`. Any variable previously extracted by an `EXTRACT` or `EVALUATE_SCRIPT` step can be referenced in subsequent `NAVIGATE`, `TYPE`, or `ASSERT_TEXT` steps:

```json
{
  "id": "step-type-dynamic",
  "name": "Enter Dynamically Extracted Value",
  "type": "TYPE",
  "targetSelector": "#input-search",
  "inputPayload": "{{searchQuery}}"
}
```
