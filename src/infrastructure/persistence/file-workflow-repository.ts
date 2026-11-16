import * as fs from 'fs';
import * as path from 'path';
import { Workflow, WorkflowSpecificationSchema } from '../../domain/entities/workflow.entity.js';

/**
 * File system repository responsible for loading, parsing, and validating workflow specification files.
 */
export class FileWorkflowRepository {
  /**
   * Reads a workflow specification from a JSON file and instantiates a validated domain Workflow entity.
   *
   * @param filePath - Path to the workflow JSON definition file.
   * @returns Instantiated and validated Workflow domain aggregate.
   * @throws Error if the file cannot be read, parsed, or violates domain rules.
   */
  public loadFromFile(filePath: string): Workflow {
    const resolvedPath = path.resolve(filePath);
    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`Workflow definition file not found: "${resolvedPath}"`);
    }

    const fileContent = fs.readFileSync(resolvedPath, 'utf-8');
    let parsedJson: unknown;

    try {
      parsedJson = JSON.parse(fileContent);
    } catch (parseError: unknown) {
      const message = parseError instanceof Error ? parseError.message : String(parseError);
      throw new Error(`Failed to parse workflow JSON in "${resolvedPath}": ${message}`);
    }

    if (!parsedJson || typeof parsedJson !== 'object') {
      throw new Error(`Workflow file content in "${resolvedPath}" must be a valid JSON object.`);
    }

    return new Workflow(parsedJson as WorkflowSpecificationSchema);
  }
}
