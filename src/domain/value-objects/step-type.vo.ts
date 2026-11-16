/**
 * Standard action types supported by the browser workflow automation engine.
 */
export enum StepType {
  NAVIGATE = 'NAVIGATE',
  CLICK = 'CLICK',
  TYPE = 'TYPE',
  EXTRACT = 'EXTRACT',
  WAIT = 'WAIT',
  SCREENSHOT = 'SCREENSHOT',
  ASSERT_TEXT = 'ASSERT_TEXT',
  EVALUATE_SCRIPT = 'EVALUATE_SCRIPT'
}
