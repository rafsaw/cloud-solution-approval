import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { approvalStatusLabels, solutionStageLabels, type ApprovalStatus } from "@csa/core";
import { createRequestScope } from "@/server/container";

const statusClasses: Record<ApprovalStatus, string> = {
  approved: "bg-emerald-100 text-emerald-800",
  pending: "bg-amber-100 text-amber-800",
  rejected: "bg-rose-100 text-rose-800",
};

async function SolutionList() {
  await connection(); // DB data is request-time data
  const { solutionService } = (await createRequestScope()).cradle;
  const solutions = await solutionService.listSolutions();

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {solutions.map((s) => {
        const approved = s.elements.filter((e) => e.status === "approved").length;
        return (
          <li key={s.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-lg font-semibold">{s.name}</h2>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClasses[s.status]}`}>
                {approvalStatusLabels[s.status]}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {s.vendorName} · {solutionStageLabels[s.stage]}
            </p>
            {s.description && <p className="mt-3 text-sm text-slate-700">{s.description}</p>}
            <p className="mt-4 text-xs text-slate-500">
              {approved} of {s.elements.length} elements approved
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
      <header className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Cloud Solution Approval</h1>
          <p className="mt-2 text-slate-600">Vendor-proposed cloud solutions and their approval progress.</p>
        </div>
        <Link href="/admin" className="text-sm font-medium text-sky-700 hover:underline">
          Admin panel →
        </Link>
      </header>
      <Suspense fallback={<p className="text-slate-500">Loading solutions…</p>}>
        <SolutionList />
      </Suspense>
    </main>
  );
}
