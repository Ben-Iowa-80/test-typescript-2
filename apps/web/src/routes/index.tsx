import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return (
    <main className="min-h-screen bg-[#f5f0e8] px-4 py-10 text-[#1f1a14]">
      <div className="mx-auto max-w-5xl">
        <section className="rounded-2xl border border-dashed border-[#c9baa2] bg-[#fffaf1] p-8 shadow-[0_12px_40px_rgba(79,55,29,0.06)]">
          <h1 className="text-2xl font-semibold tracking-tight">
            Demo Landing Page
          </h1>
          <p className="mt-2 text-sm text-[#5e4e3b]">
            Blank starter skeleton. Use the header menu to navigate to the
            demos.
          </p>
          <div className="mt-6 min-h-72 rounded-xl border border-dashed border-[#d6cab9] bg-white/60" />
        </section>
      </div>
    </main>
  );
}
