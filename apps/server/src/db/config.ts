import { z } from "zod";

const odbcEnvSchema = z.object({
  ODBC_CONNECTION_STRING: z
    .string()
    .min(1, "ODBC_CONNECTION_STRING is required"),
  ODBC_LOGIN_TIMEOUT: z.coerce.number().int().positive().default(10),
  ODBC_CONNECTION_TIMEOUT: z.coerce.number().int().positive().default(15),
  ODBC_POOL_INITIAL_SIZE: z.coerce.number().int().positive().default(1),
  ODBC_POOL_INCREMENT_SIZE: z.coerce.number().int().positive().default(1),
  ODBC_POOL_MAX_SIZE: z.coerce.number().int().positive().default(10),
  ODBC_POOL_REUSE_CONNECTIONS: z.coerce.boolean().default(true),
  ODBC_POOL_SHRINK: z.coerce.boolean().default(true),
  ODBC_QUERY_TIMEOUT: z.coerce.number().int().positive().default(30),
});

export type OdbcEnvConfig = z.infer<typeof odbcEnvSchema>;

let cachedConfig: OdbcEnvConfig | null = null;

export const getOdbcConfig = (): OdbcEnvConfig => {
  if (cachedConfig) {
    return cachedConfig;
  }

  const result = odbcEnvSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(
      `Invalid ODBC environment configuration: ${result.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ")}`,
    );
  }

  cachedConfig = result.data;
  return cachedConfig;
};
