import type { Context } from "@repo/api";
import type { Request } from "express";
import { getSessionUser, refreshSessionIfNeeded } from "../auth";
import type { OidcConfigLoader } from "../auth/oidc";
import type { createExampleDbService } from "../db";

type TransactionsService = ReturnType<typeof createExampleDbService>;

export type CreateTrpcContextFactoryOptions = {
  getOidcConfig: OidcConfigLoader;
  transactions: TransactionsService | null;
};

export const createTrpcContextFactory =
  ({ getOidcConfig, transactions }: CreateTrpcContextFactoryOptions) =>
  async ({ req }: { req: Request }): Promise<Context> => {
    await refreshSessionIfNeeded(req, getOidcConfig);

    return {
      user: getSessionUser(req),
      transactions,
    };
  };
