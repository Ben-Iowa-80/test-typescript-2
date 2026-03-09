import type { QueryClient } from "@tanstack/react-query";
import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { TanStackDevtools } from "@tanstack/react-devtools";

import Header from "../components/Header.tsx";

import appCss from "../styles.css?url";
import * as React from "react";
import {
  getQueryClient,
  TrpcReactQueryProvider,
} from "@/lib/trpcQuerySetup.tsx";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";

type RouterContext = {
  queryClient: QueryClient;
};

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "TanStack Start Starter",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <TrpcReactQueryProvider>
          <Header />
          {children}
          <TanStackDevtools
            config={{
              position: "bottom-right",
            }}
            plugins={[
              {
                name: "Tanstack Router",
                render: <TanStackRouterDevtoolsPanel />,
              },
              {
                name: "Tanstack Query",
                render: <ReactQueryDevtoolsPanel client={queryClient} />,
              },
            ]}
          />
          <Scripts />
        </TrpcReactQueryProvider>
      </body>
    </html>
  );
}

function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-[#1f1a14]">
      <div className="rounded-2xl border border-[#d6cab9] bg-white p-8 shadow-[0_8px_30px_rgba(79,55,29,0.05)]">
        <h1 className="text-2xl font-semibold tracking-tight">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-[#5e4e3b]">
          The page you requested does not exist or may have moved.
        </p>
      </div>
    </main>
  );
}
