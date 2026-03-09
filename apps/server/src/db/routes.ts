import type { Express, Request, Response } from "express";
import { z } from "zod";
import { getDbPool } from "./client";
import { queryRows } from "./operations/query";

// Adjust the SQL if your ODBC-connected database does not support SELECT literals without a FROM clause (e.g. Oracle).
const demoRowSchema = z.object({
  id: z.coerce.number(),
  status: z.string(),
});

export const registerDbRoutes = (app: Express) => {
  app.get("/db/health", async (_req: Request, res: Response) => {
    try {
      await getDbPool();
      res.json({ ok: true });
    } catch (error) {
      console.error("ODBC pool initialization failed", error);
      res.status(500).json({ ok: false, error: "Database connection failed" });
    }
  });

  app.get("/db/demo", async (_req: Request, res: Response) => {
    try {
      const rows = await queryRows(
        "SELECT 1 AS id, ? AS status",
        demoRowSchema,
        ["ok"],
      );

      res.json({ rows });
    } catch (error) {
      console.error("ODBC demo query failed", error);
      res.status(500).json({ error: "Database query failed" });
    }
  });
};
