import { getDbPool } from "../client";
import { normalizeDbError } from "../errors";
import type { OdbcResultMetadata, QueryParam } from "../types";

/**
 * Runs a parameterized ODBC statement intended for writes (INSERT/UPDATE/DELETE).
 * Usage: pass SQL with positional placeholders and matching params.
 * Inputs:
 * - `sql`: SQL text to execute (typically uses `?` placeholders for params)
 * - `params`: values bound to SQL placeholders in order (default: no params)
 * Returns:
 * - affected row count when reported by the driver, otherwise `0`
 */
export const executeStatement = async (
  sql: string,
  params: QueryParam[] = [],
): Promise<number> => {
  let rawResult: unknown;
  try {
    const pool = await getDbPool();
    rawResult = await pool.query(sql, params);
  } catch (error) {
    throw normalizeDbError(error, { operation: "write" });
  }

  if (Array.isArray(rawResult)) {
    return 0;
  }

  const metadata = rawResult as OdbcResultMetadata;
  return typeof metadata.count === "number" ? metadata.count : 0;
};
