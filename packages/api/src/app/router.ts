import {
  authRouter,
  systemRouter,
  transactionsRouter,
} from "../modules/index.js";
import { createRouter } from "../trpc/core.js";

export const appRouter = createRouter({
  system: systemRouter,
  auth: authRouter,
  transactions: transactionsRouter,
});

export type AppRouter = typeof appRouter;
