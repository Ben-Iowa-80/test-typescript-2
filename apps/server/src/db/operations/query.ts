import { getDbPool } from "../client";
import { createDbValidationError, normalizeDbError } from "../errors";
import type { QueryParam } from "../types";
import { z } from "zod";

const formatIssuePath = (path: PropertyKey[]) =>
  path.length ? path.map(String).join(".") : "(root)";

/**
 * Runs a parameterized ODBC query and validates each returned row with Zod.
 * Usage: pass SQL with positional placeholders, a row schema, and matching params.
 * Inputs:
 * - `sql`: SQL text to execute (typically uses `?` placeholders for params)
 * - `schema`: Zod schema describing a single database row
 * - `params`: values bound to SQL placeholders in order (default: no params)
 */
export const queryRows = async <TSchema extends z.ZodTypeAny>(
  sql: string,
  schema: TSchema,
  params: QueryParam[] = [],
): Promise<Array<z.infer<TSchema>>> => {
  let rawResult: unknown;
  try {
    const pool = await getDbPool();
    // Execute SQL with bound parameters to avoid manual string interpolation.
    rawResult = await pool.query(sql, params);
  } catch (error) {
    throw normalizeDbError(error, { operation: "read" });
  }

  if (!Array.isArray(rawResult)) {
    throw createDbValidationError("ODBC query did not return a row array", {
      operation: "read",
    });
  }

  const rawRows = rawResult as unknown[];
  const parsedRows: Array<z.infer<TSchema>> = [];

  for (const [index, row] of rawRows.entries()) {
    // Validate each row shape before returning typed data to callers.
    const parsed = schema.safeParse(row);
    if (!parsed.success) {
      const details = parsed.error.issues
        .map((issue) => `${formatIssuePath(issue.path)}: ${issue.message}`)
        .join("; ");
      throw createDbValidationError(
        `Invalid row returned from database at index ${index}: ${details}`,
        {
          operation: "read",
        },
      );
    }
    parsedRows.push(parsed.data);
  }

  return parsedRows;
};
