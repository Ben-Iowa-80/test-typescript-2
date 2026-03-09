import { z } from "zod";

export const transactionRowSchema = z.object({
  invoiceNumber: z.string(),
  companyName: z
    .string()
    .nullable()
    .transform((value) => value ?? undefined),
  total: z.coerce.number(),
});

export type TransactionRow = z.infer<typeof transactionRowSchema>;
