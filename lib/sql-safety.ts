/**
 * Shared helpers for user input that ends up inside a SQL statement.
 *
 * Values are always bound with `?` placeholders, so a quote in the input can
 * never break out of the value. The one place that still needs care is LIKE:
 * `%`, `_` and `\` inside a search term are wildcards for the pattern, so a
 * term like `%` would match every row. `escapeLike` neutralises them and the
 * query says `ESCAPE '\'` so the backslash is the escape character.
 */

const MAX_SEARCH_TERM = 200;

/** Escapes `%`, `_` and `\` so the term matches literally inside LIKE. */
export function escapeLike(term: string): string {
  return term
    .trim()
    .slice(0, MAX_SEARCH_TERM)
    .replace(/\\/g, "\\\\")
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_");
}

/** The LIKE pattern for a "contains" search. */
export function likePattern(term: string): string {
  return `%${escapeLike(term)}%`;
}

/**
 * Caps a `limit` coming from the query string. Without a cap a caller could
 * ask for the whole table in one response (or pass a huge number and make
 * MySQL build an enormous result set).
 */
export function clampLimit(value: unknown, fallback: number, max: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(Math.floor(n), max);
}
