import { createTRPCReact, loggerLink } from "@trpc/react-query";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { AppRouter } from "@repo/api";
import { httpBatchLink } from "@trpc/client";
import * as React from "react";

export const trpc = createTRPCReact<AppRouter>();

export function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001";
}

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}

function makeTrpcClient(trpcUrl?: string) {
  return trpc.createClient({
    links: [
      loggerLink({
        enabled: (opts) =>
          import.meta.env.DEV ||
          (opts.direction === "down" && opts.result instanceof Error),
      }),
      httpBatchLink({
        url: trpcUrl ?? `${getApiBaseUrl()}/trpc`,
        fetch: (url, options) =>
          fetch(url, {
            ...options,
            credentials: "include",
          }),
      }),
    ],
  });
}

let browserQueryClient: QueryClient | undefined;
let browserTrpcClient: ReturnType<typeof makeTrpcClient> | undefined;

export function getQueryClient() {
  if (typeof window === "undefined") return makeQueryClient();
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
}

export function getTrpcClient(trpcUrl?: string) {
  if (typeof window === "undefined") return makeTrpcClient(trpcUrl);
  if (!browserTrpcClient) browserTrpcClient = makeTrpcClient(trpcUrl);
  return browserTrpcClient;
}

export function TrpcReactQueryProvider(props: {
  children: React.ReactNode;
  trpcUrl?: string;
}) {
  const queryClient = getQueryClient();

  const [client] = React.useState(() => getTrpcClient(props.trpcUrl));

  return (
    <trpc.Provider client={client} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        {props.children}
      </QueryClientProvider>
    </trpc.Provider>
  );
}
