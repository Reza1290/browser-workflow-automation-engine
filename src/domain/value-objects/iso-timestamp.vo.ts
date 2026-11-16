/**
 * Value object representing an ISO 8601 compliant UTC timestamp string.
 * Strictly adheres to the ISO 8601 standard format: YYYY-MM-DDTHH:mm:ss.sssZ.
 */
export class IsoTimestamp {
  private readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  /**
   * Generates a new IsoTimestamp representing the current system time in UTC.
   *
   * @returns A validated IsoTimestamp instance.
   */
  public static now(): IsoTimestamp {
    return new IsoTimestamp(new Date().toISOString());
  }

  /**
   * Creates an IsoTimestamp from an existing ISO 8601 formatted string.
   *
   * @param candidate - An ISO 8601 date string to validate and wrap.
   * @throws RangeError if the candidate string is not a valid ISO 8601 date.
   * @returns A validated IsoTimestamp instance.
   */
  public static fromString(candidate: string): IsoTimestamp {
    const parsedDate = new Date(candidate);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new RangeError(`Invalid ISO 8601 date format provided: "${candidate}"`);
    }
    return new IsoTimestamp(parsedDate.toISOString());
  }

  /**
   * Returns the ISO 8601 string representation.
   *
   * @returns Formatted UTC date string.
   */
  public toString(): string {
    return this.value;
  }

  /**
   * Returns the timestamp as a numeric Unix epoch millisecond value.
   *
   * @returns Epoch milliseconds.
   */
  public toEpochMilliseconds(): number {
    return new Date(this.value).getTime();
  }
}
