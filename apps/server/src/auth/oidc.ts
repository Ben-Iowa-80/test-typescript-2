import type { AuthUser } from "@repo/api";
import * as oidc from "openid-client";

export type AuthRoutesOptions = {
  issuerUrl: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  webOrigin: string;
};

export type StoredTokenSet = {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  expiresAt?: number;
  tokenType?: string;
  scope?: string;
};

export type StoredOidcSession = {
  tokenSet: StoredTokenSet;
  user: AuthUser;
};

export type OidcConfigLoader = () => Promise<
  Awaited<ReturnType<typeof oidc.discovery>>
>;

function decodeJwtPayload(jwt?: string): Record<string, unknown> | null {
  if (!jwt) return null;
  const parts = jwt.split(".");
  if (parts.length < 2) return null;
  try {
    const payload = Buffer.from(parts[1], "base64url").toString("utf8");
    return JSON.parse(payload) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function extractRoles(accessToken?: string) {
  const payload = decodeJwtPayload(accessToken);
  const realmAccess = payload?.realm_access;
  if (
    realmAccess &&
    typeof realmAccess === "object" &&
    Array.isArray((realmAccess as { roles?: unknown[] }).roles)
  ) {
    return (realmAccess as { roles: unknown[] }).roles.filter(
      (role): role is string => typeof role === "string",
    );
  }
  return [];
}

function readString(record: Record<string, unknown>, key: string) {
  return typeof record[key] === "string" ? record[key] : undefined;
}

function readNumber(record: Record<string, unknown>, key: string) {
  return typeof record[key] === "number" ? record[key] : undefined;
}

function userFromTokenPayload(
  tokenPayload: Record<string, unknown>,
  previousUser?: AuthUser,
): AuthUser {
  const claims = decodeJwtPayload(readString(tokenPayload, "id_token")) ?? {};
  const sub =
    typeof claims.sub === "string" ? claims.sub : (previousUser?.sub ?? "");
  if (!sub) {
    throw new Error("Token response did not include a valid subject claim");
  }

  const nextRolesFromAccessToken = extractRoles(
    readString(tokenPayload, "access_token"),
  );

  return {
    sub,
    preferredUsername:
      typeof claims.preferred_username === "string"
        ? claims.preferred_username
        : previousUser?.preferredUsername,
    email:
      typeof claims.email === "string" ? claims.email : previousUser?.email,
    name: typeof claims.name === "string" ? claims.name : previousUser?.name,
    roles:
      nextRolesFromAccessToken.length > 0
        ? nextRolesFromAccessToken
        : (previousUser?.roles ?? []),
  };
}

export function createOidcConfigLoader(options: AuthRoutesOptions) {
  let oidcConfigPromise: Promise<
    Awaited<ReturnType<typeof oidc.discovery>>
  > | null = null;

  return async function getOidcConfig() {
    if (!oidcConfigPromise) {
      oidcConfigPromise = oidc.discovery(
        new URL(options.issuerUrl),
        options.clientId,
        options.clientSecret,
      );
    }
    return oidcConfigPromise;
  };
}

export async function createAuthorizationRequest(
  getOidcConfig: OidcConfigLoader,
  options: AuthRoutesOptions,
) {
  const config = await getOidcConfig();
  const state = oidc.randomState();
  const codeVerifier = oidc.randomPKCECodeVerifier();
  const codeChallenge = await oidc.calculatePKCECodeChallenge(codeVerifier);

  const authorizationUrl = oidc.buildAuthorizationUrl(config, {
    redirect_uri: options.redirectUri,
    scope: "openid profile email",
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    state,
  });

  return {
    state,
    codeVerifier,
    authorizationUrl: authorizationUrl.toString(),
  };
}

export async function exchangeAuthorizationCode(
  getOidcConfig: OidcConfigLoader,
  currentUrl: URL,
  storedPkce: { codeVerifier: string; state: string },
) {
  const config = await getOidcConfig();
  const tokenResponse = await oidc.authorizationCodeGrant(config, currentUrl, {
    pkceCodeVerifier: storedPkce.codeVerifier,
    expectedState: storedPkce.state,
  });
  const tokenPayload = tokenResponse as unknown as Record<string, unknown>;
  const user = userFromTokenPayload(tokenPayload);

  return {
    tokenSet: {
      accessToken: readString(tokenPayload, "access_token") ?? "",
      refreshToken: readString(tokenPayload, "refresh_token"),
      idToken: readString(tokenPayload, "id_token"),
      expiresAt: readNumber(tokenPayload, "expires_in")
        ? Date.now() + (readNumber(tokenPayload, "expires_in") as number) * 1000
        : undefined,
      tokenType: readString(tokenPayload, "token_type"),
      scope: readString(tokenPayload, "scope"),
    },
    user,
  } satisfies StoredOidcSession;
}

export async function buildLogoutUrl(
  getOidcConfig: OidcConfigLoader,
  options: AuthRoutesOptions,
  idTokenHint?: string,
) {
  const config = await getOidcConfig().catch(() => null);
  const endSessionEndpoint = config?.serverMetadata().end_session_endpoint;

  if (!endSessionEndpoint) return null;

  const url = new URL(endSessionEndpoint);
  url.searchParams.set("client_id", options.clientId);
  url.searchParams.set("post_logout_redirect_uri", options.webOrigin);
  if (idTokenHint) {
    url.searchParams.set("id_token_hint", idTokenHint);
  }
  return url.toString();
}

export async function refreshOidcSession(
  getOidcConfig: OidcConfigLoader,
  currentSession: StoredOidcSession,
) {
  const refreshToken = currentSession.tokenSet.refreshToken;
  if (!refreshToken) {
    throw new Error("Cannot refresh session without a refresh token");
  }

  const config = await getOidcConfig();
  const tokenResponse = await oidc.refreshTokenGrant(config, refreshToken);
  const tokenPayload = tokenResponse as unknown as Record<string, unknown>;
  const user = userFromTokenPayload(tokenPayload, currentSession.user);

  return {
    tokenSet: {
      accessToken:
        readString(tokenPayload, "access_token") ??
        currentSession.tokenSet.accessToken,
      refreshToken:
        readString(tokenPayload, "refresh_token") ??
        currentSession.tokenSet.refreshToken,
      idToken:
        readString(tokenPayload, "id_token") ?? currentSession.tokenSet.idToken,
      expiresAt: readNumber(tokenPayload, "expires_in")
        ? Date.now() + (readNumber(tokenPayload, "expires_in") as number) * 1000
        : currentSession.tokenSet.expiresAt,
      tokenType:
        readString(tokenPayload, "token_type") ??
        currentSession.tokenSet.tokenType,
      scope: readString(tokenPayload, "scope") ?? currentSession.tokenSet.scope,
    },
    user,
  } satisfies StoredOidcSession;
}
