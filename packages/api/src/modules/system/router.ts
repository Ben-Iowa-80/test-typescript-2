import { z } from "zod";
import { createRouter, publicProcedure } from "../../trpc/core.js";

export const systemRouter = createRouter({
  hello: publicProcedure
    .input(z.object({ name: z.string().optional() }).optional())
    .query(({ input }) => {
      const name = input?.name ?? "world";
      return { message: `Hello ${name}!` };
    }),
});
