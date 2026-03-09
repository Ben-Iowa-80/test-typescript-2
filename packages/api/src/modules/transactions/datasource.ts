import type { TransactionRow } from "./contract.js";

export type TransactionsDataSource = {
  getLastTransactions: (limit: number) => Promise<TransactionRow[]>;
};
