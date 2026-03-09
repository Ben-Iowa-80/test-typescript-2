import { initTRPC, TRPCError } from "@trpc/server";
import type { TransactionsDataSource } from "../modules/transactions/datasource.js";

export type AuthUser = {
  sub: string;
  preferredUsername?: string;
  email?: string;
  name?: string;
  roles: string[];
};

export type Context = {
  user: AuthUser | null;
  transactions: TransactionsDataSource | null;
};

const t = initTRPC.context<Context>().create();

export const createRouter = t.router;
export const mergeRouters = t.mergeRouters;
export const publicProcedure = t.procedure;

const requireUser = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required",
    });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);
