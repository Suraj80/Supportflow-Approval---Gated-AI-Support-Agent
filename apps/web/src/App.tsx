import { useQuery } from "@tanstack/react-query";

type HealthResponse = {
  status: string;
  api_version: string;
};

async function fetchApiHealth(): Promise<HealthResponse> {
  const response = await fetch("/api/v1/health");
  if (!response.ok) throw new Error("API is unavailable");
  return response.json() as Promise<HealthResponse>;
}

export default function App() {
  const health = useQuery({
    queryKey: ["api-health"],
    queryFn: fetchApiHealth,
    retry: 1,
  });

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-16 text-slate-900">
      <section className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">
          SupportFlow v2
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Support workspace starter
        </h1>
        <p className="mt-4 max-w-2xl text-slate-600">
          The project shell is ready for the first walking-skeleton slice. Customer chat,
          tenant identity, and approval workflows will be added in their planned phases.
        </p>
        <div className="mt-8 flex items-center gap-3 rounded-xl bg-slate-50 p-4">
          <span
            aria-hidden="true"
            className={`size-2.5 rounded-full ${health.isSuccess ? "bg-emerald-500" : health.isError ? "bg-rose-500" : "bg-amber-400"}`}
          />
          <p className="text-sm text-slate-700" role="status">
            {health.isSuccess
              ? `API connected (${health.data.api_version})`
              : health.isError
                ? "API not reachable. Start the backend to connect."
                : "Connecting to the API…"}
          </p>
        </div>
      </section>
    </main>
  );
}
