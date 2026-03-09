import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createRouter, protectedProcedure } from "../../trpc/core.js";

export const transactionsRouter = createRouter({
  lastTransactions: protectedProcedure
    .input(
      z
        .object({
          limit: z.coerce.number().int().positive().max(100).optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const limit = input?.limit ?? 10;

      if (!ctx.transactions) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Transactions data source is not configured",
        });
      }

      const rows = await ctx.transactions.getLastTransactions(limit);
      return { rows };
    }),
});
