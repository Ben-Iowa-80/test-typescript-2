import "dotenv/config";
import express from "express";
import { appRouter } from "@repo/api";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import cors from "cors";
import session from "express-session";
import { createOidcConfigLoader } from "./auth";
import { closeDbPool, createExampleDbService } from "./db";
import { registerHttpRoutes } from "./http/routes";
import { createTrpcContextFactory } from "./trpc/context";

const requiredEnv = (name: string) => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

const SERVER_PORT = Number(process.env.PORT ?? 3001);
const WEB_ORIGIN = process.env.WEB_ORIGIN ?? "http://localhost:3000";
const KEYCLOAK_ISSUER_URL = requiredEnv("KEYCLOAK_ISSUER_URL").replace(
  /\/$/,
  "",
);
const KEYCLOAK_CLIENT_ID = requiredEnv("KEYCLOAK_CLIENT_ID");
const KEYCLOAK_CLIENT_SECRET = requiredEnv("KEYCLOAK_CLIENT_SECRET");
const KEYCLOAK_REDIRECT_URI =
  process.env.KEYCLOAK_REDIRECT_URI ??
  `http://localhost:${SERVER_PORT}/auth/callback`;
const SESSION_SECRET = requiredEnv("SESSION_SECRET");
const SESSION_SECURE_COOKIE = process.env.SESSION_SECURE_COOKIE === "true";

const app = express();
const transactionsDb = createExampleDbService();
app.set("trust proxy", 1);

app.use(
  cors({
    origin: [WEB_ORIGIN, "http://localhost:3000", "http://localhost:5173"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

app.options(/.*/, cors());

app.use(express.json());
app.use(
  session({
    name: "bff.sid",
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: SESSION_SECURE_COOKIE,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 8,
    },
  }),
);

const getOidcConfig = createOidcConfigLoader({
  issuerUrl: KEYCLOAK_ISSUER_URL,
  clientId: KEYCLOAK_CLIENT_ID,
  clientSecret: KEYCLOAK_CLIENT_SECRET,
  redirectUri: KEYCLOAK_REDIRECT_URI,
  webOrigin: WEB_ORIGIN,
});

registerHttpRoutes(app, {
  auth: {
    issuerUrl: KEYCLOAK_ISSUER_URL,
    clientId: KEYCLOAK_CLIENT_ID,
    clientSecret: KEYCLOAK_CLIENT_SECRET,
    redirectUri: KEYCLOAK_REDIRECT_URI,
    webOrigin: WEB_ORIGIN,
  },
  getOidcConfig,
});

app.use(
  "/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext: createTrpcContextFactory({
      getOidcConfig,
      transactions: transactionsDb,
    }),
  }),
);

const server = app.listen(SERVER_PORT, () =>
  console.log(`Server running on port ${SERVER_PORT}`),
);

const shutdown = async (signal: NodeJS.Signals) => {
  console.log(`${signal} received, shutting down...`);
  server.close(async () => {
    try {
      await closeDbPool();
    } catch (error) {
      console.error("Failed to close ODBC pool cleanly", error);
    } finally {
      process.exit(0);
    }
  });
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
