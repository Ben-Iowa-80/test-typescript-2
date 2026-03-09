import { transactionRowSchema, type TransactionsDataSource } from "@repo/api";
import { queryRows } from "../operations/query";

// Example starter DB service. Use this pattern for additional domain services.
export const createExampleDbService = (): TransactionsDataSource => ({
  async getLastTransactions(limit: number) {
    // Replace this SQL with your database-specific query.
    // Keep the aliases (`invoiceNumber`, `companyName`, `total`) so the shared Zod schema matches.
    // `companyName` can be NULL in SQL; the schema transforms NULL -> undefined.
    const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)));
    const sql = `
      select t.invoice_number as "invoiceNumber",
             t.company_name   as "companyName",
             t.total          as "total"
      from TOMV3.TRANSACTION t
      order by t.timestamp desc
        fetch first ${safeLimit} rows only
    `;

    return queryRows(sql, transactionRowSchema);
  },
});
