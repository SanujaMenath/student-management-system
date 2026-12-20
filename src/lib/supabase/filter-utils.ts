const UUID_REGEX =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/**
 * Validates whether a string is a properly formatted UUID.
 */
export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

/**
 * Safely escapes a search term for PostgREST `.or()` filter expressions.
 * Quotes the pattern and escapes backslashes/quotes so commas, parentheses,
 * and colons cannot break or inject into the PostgREST boolean filter AST.
 */
export function escapePostgrestFilterPattern(term: string): string {
  const sanitized = term
    .replace(/[\r\n\t]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');
  return `"%${sanitized}%"`;
}
