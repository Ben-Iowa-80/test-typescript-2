import { createRouter, protectedProcedure } from "../../trpc/core.js";

export const authRouter = createRouter({
  me: protectedProcedure.query(({ ctx }) => {
    return { user: ctx.user };
  }),
});
