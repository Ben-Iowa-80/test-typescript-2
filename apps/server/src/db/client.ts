import { getOdbcConfig } from "./config";

type OdbcPool = Awaited<ReturnType<(typeof import("odbc"))["pool"]>>;

let poolPromise: Promise<OdbcPool> | null = null;
let odbcModulePromise: Promise<typeof import("odbc")> | null = null;

const getOdbcModule = async (): Promise<typeof import("odbc")> => {
  if (!odbcModulePromise) {
    odbcModulePromise = import("odbc").catch((error) => {
      odbcModulePromise = null;
      throw new Error(
        `Failed to load 'odbc' native bindings. Install a supported Node.js version and rebuild the package. Original error: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    });
  }

  return odbcModulePromise;
};

export const getDbPool = async () => {
  if (!poolPromise) {
    const config = getOdbcConfig();
    poolPromise = getOdbcModule()
      .then((odbc) =>
        odbc.pool({
          connectionString: config.ODBC_CONNECTION_STRING,
          loginTimeout: config.ODBC_LOGIN_TIMEOUT,
          connectionTimeout: config.ODBC_CONNECTION_TIMEOUT,
          initialSize: config.ODBC_POOL_INITIAL_SIZE,
          incrementSize: config.ODBC_POOL_INCREMENT_SIZE,
          maxSize: config.ODBC_POOL_MAX_SIZE,
          reuseConnections: config.ODBC_POOL_REUSE_CONNECTIONS,
          shrink: config.ODBC_POOL_SHRINK,
        }),
      )
      .catch((error) => {
        poolPromise = null;
        throw error;
      });
  }

  return poolPromise;
};

export const closeDbPool = async (): Promise<void> => {
  if (!poolPromise) {
    return;
  }

  const pool = await poolPromise;
  await pool.close();
  poolPromise = null;
};
