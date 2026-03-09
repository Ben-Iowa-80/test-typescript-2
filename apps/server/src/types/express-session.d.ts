import "express-session";
import type { AuthUser } from "@repo/api";

declare module "express-session" {
  interface SessionData {
    oidc?: {
      tokenSet: {
        accessToken: string;
        refreshToken?: string;
        idToken?: string;
        expiresAt?: number;
        tokenType?: string;
        scope?: string;
      };
      user: AuthUser;
    };
    oidcPkce?: {
      state: string;
      codeVerifier: string;
      createdAt: number;
    };
  }
}
