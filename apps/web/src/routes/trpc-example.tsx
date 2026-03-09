import { createFileRoute } from "@tanstack/react-router";
import { trpc } from "@/lib/trpcQuerySetup.tsx";

export const Route = createFileRoute("/trpc-example")({
  component: RouteComponent,
});

function RouteComponent() {
  const hello = trpc.system.hello.useQuery({ name: "from /trpc-example" });

  return (
    <div>
      <h2>tRPC test: hello</h2>

      {hello.isLoading ? (
        <p>Loading…</p>
      ) : hello.isError ? (
        <pre style={{ color: "crimson" }}>{hello.error.message}</pre>
      ) : (
        <pre>{JSON.stringify(hello.data, null, 2)}</pre>
      )}

      <button onClick={() => hello.refetch()} disabled={hello.isRefetching}>
        {hello.isRefetching ? "Refetching…" : "Refetch"}
      </button>
    </div>
  );
}
