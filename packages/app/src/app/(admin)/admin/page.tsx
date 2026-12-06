import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  approvalStatusLabels,
  solutionElementKindLabels,
  solutionStageLabels,
  type ApprovalStatus,
} from "@csa/core";
import { Badge } from "@csa/ui/components/badge";
import { Button } from "@csa/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@csa/ui/components/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@csa/ui/components/table";
import { createRequestScope } from "@/server/container";

const statusVariant: Record<ApprovalStatus, "default" | "secondary" | "destructive"> = {
  approved: "default",
  pending: "secondary",
  rejected: "destructive",
};

function StatusBadge({ status }: { status: ApprovalStatus }) {
  return <Badge variant={statusVariant[status]}>{approvalStatusLabels[status]}</Badge>;
}

async function SolutionsOverview() {
  await connection(); // DB data is request-time data
  const { solutionService } = (await createRequestScope()).cradle;
  const solutions = await solutionService.listSolutions();

  return (
    <div className="grid gap-6">
      {solutions.map((s) => (
        <Card key={s.id}>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              {s.name} <StatusBadge status={s.status} />
            </CardTitle>
            <CardDescription>
              {s.vendorName} · Stage: {solutionStageLabels[s.stage]}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Element</TableHead>
                  <TableHead>Kind</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {s.elements.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.name}</TableCell>
                    <TableCell>{solutionElementKindLabels[e.kind]}</TableCell>
                    <TableCell>{e.version ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      <StatusBadge status={e.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Solutions</h1>
          <p className="text-muted-foreground text-sm">Approval state of every submitted solution element.</p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/">View public site</Link>
        </Button>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">Loading solutions…</p>}>
        <SolutionsOverview />
      </Suspense>
    </main>
  );
}
