import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GuestTavern } from "@/components/tavern/guest";
import { tables } from "@/lib/tavern/catalog";

export function generateStaticParams() {
  return tables.map((table) => ({ table }));
}

async function TableMenu({ params }: PageProps<"/table/[table]">) {
  const { table } = await params;
  if (!tables.includes(table)) notFound();
  return <GuestTavern table={table} />;
}

export default function TablePage(props: PageProps<"/table/[table]">) {
  return (
    <Suspense
      fallback={
        <div className="tv">
          <main className="tv-main">正在准备酒单…</main>
        </div>
      }
    >
      <TableMenu {...props} />
    </Suspense>
  );
}
