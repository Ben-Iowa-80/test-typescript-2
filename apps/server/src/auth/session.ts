import type { AuthUser } from "@repo/api";
import type { Request } from "express";
import type { OidcConfigLoader } from "./oidc";
import { refreshOidcSession } from "./oidc";

const ACCESS_TOKEN_REFRESH_SKEW_MS = 60_000;

export function getSessionUser(req: Request): AuthUser | null {
  return req.session.oidc?.user ?? null;
}

function shouldRefreshAccessToken(req: Request) {
  const expiresAt = req.session.oidc?.tokenSet.expiresAt;
  const refreshToken = req.session.oidc?.tokenSet.refreshToken;
  if (!expiresAt || !refreshToken) return false;
  return expiresAt <= Date.now() + ACCESS_TOKEN_REFRESH_SKEW_MS;
}

export async function refreshSessionIfNeeded(
  req: Request,
  getOidcConfig: OidcConfigLoader,
) {
  if (!req.session.oidc || !shouldRefreshAccessToken(req)) {
    return;
  }

  try {
    req.session.oidc = await refreshOidcSession(
      getOidcConfig,
      req.session.oidc,
    );
  } catch (error) {
    console.error("Failed to refresh session tokens", error);
    delete req.session.oidc;
  }
}
