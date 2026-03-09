import type { Express } from "express";

import {
  buildLogoutUrl,
  createAuthorizationRequest,
  createOidcConfigLoader,
  exchangeAuthorizationCode,
  type OidcConfigLoader,
  type AuthRoutesOptions,
} from "./oidc";
import { getSessionUser, refreshSessionIfNeeded } from "./session";

export function registerAuthRoutes(
  app: Express,
  options: AuthRoutesOptions,
  getOidcConfig: OidcConfigLoader = createOidcConfigLoader(options),
) {
  app.get("/auth/login", async (req, res) => {
    try {
      const { state, codeVerifier, authorizationUrl } =
        await createAuthorizationRequest(getOidcConfig, options);

      req.session.oidcPkce = {
        state,
        codeVerifier,
        createdAt: Date.now(),
      };

      res.redirect(authorizationUrl);
    } catch (error) {
      console.error("Failed to start login flow", error);
      res.status(500).json({ error: "Failed to start login flow" });
    }
  });

  app.get("/auth/callback", async (req, res) => {
    const code =
      typeof req.query.code === "string" ? req.query.code : undefined;
    const state =
      typeof req.query.state === "string" ? req.query.state : undefined;
    const storedPkce = req.session.oidcPkce;

    if (!code || !state || !storedPkce || state !== storedPkce.state) {
      res.status(400).send("Invalid authorization callback");
      return;
    }

    try {
      const host = req.get("host");
      if (!host) {
        res.status(400).send("Missing host header");
        return;
      }

      const currentUrl = new URL(`${req.protocol}://${host}${req.originalUrl}`);
      req.session.oidc = await exchangeAuthorizationCode(
        getOidcConfig,
        currentUrl,
        storedPkce,
      );
      delete req.session.oidcPkce;

      res.redirect(options.webOrigin);
    } catch (error) {
      console.error("Failed to complete login flow", error);
      res.status(500).send("Authentication failed");
    }
  });

  app.get("/auth/me", async (req, res) => {
    await refreshSessionIfNeeded(req, getOidcConfig);
    const user = getSessionUser(req);
    res.json({ authenticated: Boolean(user), user });
  });

  app.post("/auth/logout", async (req, res) => {
    const idTokenHint = req.session.oidc?.tokenSet.idToken;
    const logoutUrl = await buildLogoutUrl(getOidcConfig, options, idTokenHint);

    req.session.destroy((error) => {
      if (error) {
        console.error("Failed to destroy session", error);
        res.status(500).json({ error: "Failed to logout" });
        return;
      }
      res.clearCookie("bff.sid");
      res.json({ ok: true, logoutUrl });
    });
  });
}
