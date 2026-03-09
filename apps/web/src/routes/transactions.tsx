import * as React from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { queryOptions } from "@tanstack/react-query";
import { getQueryKey } from "@trpc/react-query";
import { getApiBaseUrl, getTrpcClient, trpc } from "@/lib/trpcQuerySetup.tsx";

export const Route = createFileRoute("/transactions")({
  loader: async ({ context }) => {
    // SSR prefetch for this protected query does not have access to the browser's
    // session cookie unless we explicitly forward request headers to the API.
    // Skip on the server to avoid false 401s and login redirect loops after auth callback.
    if (typeof window === "undefined") {
      return null;
    }

    const input = { limit: 10 };
    const trpcClient = getTrpcClient();
    const loginHref = `${getApiBaseUrl()}/auth/login`;

    try {
      return await context.queryClient.ensureQueryData(
        queryOptions({
          queryKey: getQueryKey(
            trpc.transactions.lastTransactions,
            input,
            "query",
          ),
          queryFn: () => trpcClient.transactions.lastTransactions.query(input),
        }),
      );
    } catch (error) {
      if (getTrpcErrorCode(error) === "UNAUTHORIZED") {
        throw redirect({ href: loginHref });
      }

      throw error;
    }
  },
  component: TransactionsPage,
});

function TransactionsPage() {
  const [limitInput, setLimitInput] = React.useState("10");
  const [submittedLimit, setSubmittedLimit] = React.useState<
    number | undefined
  >(10);
  const [isPending, startTransition] = React.useTransition();

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = limitInput.trim();
    if (!trimmed) {
      setSubmittedLimit(10);
      setLimitInput("10");
      return;
    }

    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return;
    }

    startTransition(() => {
      setSubmittedLimit(Math.min(100, Math.floor(parsed)));
    });
  };

  return (
    <main className="min-h-screen bg-[#f5f0e8] px-4 py-10 text-[#1f1a14]">
      <div className="mx-auto max-w-4xl">
        <section className="rounded-2xl border border-[#c9baa2] bg-[#fffaf1] p-6 shadow-[0_12px_40px_rgba(79,55,29,0.08)]">
          <h1 className="text-2xl font-semibold tracking-tight">
            Recent Transactions
          </h1>
          <p className="mt-2 text-sm text-[#5e4e3b]">
            Enter how many rows to fetch (defaults to 10).
          </p>

          <form
            onSubmit={onSubmit}
            className="mt-5 flex flex-col gap-3 sm:flex-row"
          >
            <label className="flex-1">
              <span className="mb-1 block text-xs font-medium uppercase tracking-[0.14em] text-[#6b5a45]">
                Row Count
              </span>
              <input
                type="number"
                min={1}
                max={100}
                step={1}
                value={limitInput}
                onChange={(e) => setLimitInput(e.target.value)}
                className="w-full rounded-xl border border-[#cdbda7] bg-white px-4 py-3 text-base outline-none ring-0 transition focus:border-[#9d6b35] focus:shadow-[0_0_0_3px_rgba(157,107,53,0.15)]"
                placeholder="10"
              />
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="h-fit rounded-xl bg-[#9d6b35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#865a2c] disabled:cursor-not-allowed disabled:opacity-70 sm:mt-6"
            >
              {isPending ? "Loading..." : "Fetch Transactions"}
            </button>
          </form>
        </section>

        <section className="mt-6 rounded-2xl border border-[#d6cab9] bg-white p-4 shadow-[0_8px_30px_rgba(79,55,29,0.05)]">
          <TransactionsErrorBoundary key={submittedLimit ?? 10}>
            <React.Suspense
              fallback={
                <p className="text-sm text-[#5e4e3b]">
                  Loading transactions...
                </p>
              }
            >
              <TransactionsTable submittedLimit={submittedLimit} />
            </React.Suspense>
          </TransactionsErrorBoundary>
        </section>
      </div>
    </main>
  );
}

function TransactionsTable({
  submittedLimit,
}: {
  submittedLimit: number | undefined;
}) {
  const [data] = trpc.transactions.lastTransactions.useSuspenseQuery(
    submittedLimit ? { limit: submittedLimit } : undefined,
  );

  return (
    <>
      <div className="grid grid-cols-12 gap-3 border-b border-[#eadfce] px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#6b5a45]">
        <div className="col-span-4">Invoice</div>
        <div className="col-span-5">Company</div>
        <div className="col-span-3 text-right">Total</div>
      </div>

      <div className="divide-y divide-[#f1e8da]">
        {(data.rows ?? []).map((row, index) => (
          <div
            key={`${row.invoiceNumber}-${index}`}
            className="grid grid-cols-12 gap-3 px-3 py-3 text-sm"
          >
            <div className="col-span-4 font-medium text-[#2d241b]">
              {row.invoiceNumber}
            </div>
            <div className="col-span-5 text-[#5e4e3b]">
              {row.companyName ?? "N/A"}
            </div>
            <div className="col-span-3 text-right font-medium tabular-nums text-[#2d241b]">
              {row.total.toLocaleString()}
            </div>
          </div>
        ))}

        {!data.rows?.length && (
          <div className="px-3 py-6 text-sm text-[#5e4e3b]">
            No transactions returned.
          </div>
        )}
      </div>
    </>
  );
}

class TransactionsErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: unknown | null }
> {
  state = { error: null as unknown | null };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  componentDidCatch(error: unknown) {
    if (
      typeof window !== "undefined" &&
      getTrpcErrorCode(error) === "UNAUTHORIZED"
    ) {
      window.location.href = `${getApiBaseUrl()}/auth/login`;
    }
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    const message = getTrpcErrorMessage(this.state.error);
    const isUnauthorized =
      getTrpcErrorCode(this.state.error) === "UNAUTHORIZED";

    return (
      <div
        className={`rounded-xl border px-4 py-3 text-sm ${
          isUnauthorized
            ? "border-[#e9d8b4] bg-[#fff7e8] text-[#6b4f1d]"
            : "border-[#f3c7c3] bg-[#fff1f0] text-[#b42318]"
        }`}
      >
        {isUnauthorized
          ? "Authentication required. Redirecting to sign in..."
          : message}
      </div>
    );
  }
}

function getTrpcErrorCode(error: unknown): string | undefined {
  if (
    error &&
    typeof error === "object" &&
    "data" in error &&
    error.data &&
    typeof error.data === "object" &&
    "code" in error.data &&
    typeof error.data.code === "string"
  ) {
    return error.data.code;
  }

  return undefined;
}

function getTrpcErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Failed to load transactions.";
}
