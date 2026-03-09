type DbOperationType = "pool" | "read" | "write";

export type DbErrorKind =
  | "connection"
  | "timeout"
  | "constraint"
  | "validation"
  | "query";

type NormalizeDbErrorOptions = {
  operation: DbOperationType;
};

type OdbcErrorDetail = {
  state?: string;
};

type OdbcLikeError = {
  code?: string | number;
  odbcErrors?: OdbcErrorDetail[];
  sqlstate?: string;
  state?: string;
};

const getSqlState = (error: OdbcLikeError): string | null => {
  const state =
    error.sqlstate ??
    error.state ??
    error.odbcErrors?.find((detail) => typeof detail.state === "string")?.state;

  return typeof state === "string" && state.length > 0
    ? state.toUpperCase()
    : null;
};

const classifyDbError = (
  sqlState: string | null,
  code: string | number | undefined,
): DbErrorKind => {
  const normalizedCode =
    typeof code === "string" ? code.toUpperCase() : String(code ?? "");

  if (sqlState === "HYT00" || sqlState === "HYT01") {
    return "timeout";
  }

  if (sqlState?.startsWith("08") || normalizedCode.includes("ECONN")) {
    return "connection";
  }

  if (sqlState?.startsWith("23")) {
    return "constraint";
  }

  return "query";
};

const defaultMessageForKind = (
  kind: DbErrorKind,
  operation: DbOperationType,
) => {
  if (kind === "connection") {
    return "Database connection failed";
  }

  if (kind === "timeout") {
    return "Database request timed out";
  }

  if (kind === "constraint") {
    return operation === "write"
      ? "Database write violated a constraint"
      : "Database constraint error";
  }

  if (kind === "validation") {
    return "Database row validation failed";
  }

  return operation === "write"
    ? "Database write operation failed"
    : "Database query failed";
};

export class DbOperationError extends Error {
  readonly kind: DbErrorKind;
  readonly operation: DbOperationType;
  readonly sqlState: string | null;

  constructor(params: {
    cause: unknown;
    kind: DbErrorKind;
    message: string;
    operation: DbOperationType;
    sqlState?: string | null;
  }) {
    super(params.message, { cause: params.cause });
    this.name = "DbOperationError";
    this.kind = params.kind;
    this.operation = params.operation;
    this.sqlState = params.sqlState ?? null;
  }
}

export const isDbOperationError = (error: unknown): error is DbOperationError =>
  error instanceof DbOperationError;

export const normalizeDbError = (
  cause: unknown,
  options: NormalizeDbErrorOptions,
): DbOperationError => {
  if (isDbOperationError(cause)) {
    return cause;
  }

  const odbcError = cause as OdbcLikeError;
  const sqlState = getSqlState(odbcError);
  const kind = classifyDbError(sqlState, odbcError.code);

  return new DbOperationError({
    cause,
    kind,
    operation: options.operation,
    sqlState,
    message: defaultMessageForKind(kind, options.operation),
  });
};

export const createDbValidationError = (
  message: string,
  options: NormalizeDbErrorOptions,
): DbOperationError =>
  new DbOperationError({
    cause: new Error(message),
    kind: "validation",
    operation: options.operation,
    message: defaultMessageForKind("validation", options.operation),
  });
