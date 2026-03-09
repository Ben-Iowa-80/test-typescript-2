import type { Express } from "express";
import { getGreeting } from "@repo/shared";
import type { OidcConfigLoader, AuthRoutesOptions } from "../auth/oidc";
import { registerAuthRoutes } from "../auth";
import { registerDbRoutes } from "../db";

export type RegisterHttpRoutesOptions = {
  auth: AuthRoutesOptions;
  getOidcConfig: OidcConfigLoader;
};

export const registerHttpRoutes = (
  app: Express,
  options: RegisterHttpRoutesOptions,
) => {
  app.get("/", (_req, res) => {
    res.send(getGreeting("Node Server"));
  });

  registerAuthRoutes(app, options.auth, options.getOidcConfig);
  registerDbRoutes(app);
};
