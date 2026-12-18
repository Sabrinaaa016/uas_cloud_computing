import type { Metadata } from "next";
import { Search } from "lucide-react";
import { Breadcrumb, StatusBar } from "@/components/explorer-chrome";
import { SearchFilters } from "@/components/search-filters";
import { SearchResults } from "@/components/search-results";
import { getBucketNames, searchFiles } from "@/lib/queries";
import { searchParamsSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Pencarian" };

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SearchPage({ searchParams }: PageProps) {
  const raw = await searchParams;
  // Nilai tidak valid dijatuhkan ke default oleh .catch() di schema.
  const params = searchParamsSchema.parse({
    q: typeof raw.q === "string" ? raw.q : "",
    bucket: typeof raw.bucket === "string" ? raw.bucket : "",
    type: typeof raw.type === "string" ? raw.type : "",
    page: typeof raw.page === "string" ? raw.page : "1",
  });

  const [bucketNames, result] = await Promise.all([getBucketNames(), searchFiles(params)]);

  return (
    <>
      <header className="border-b border-line bg-bg px-6 pt-4 pb-4">
        <Breadcrumb items={[{ label: "Semua bucket", href: "/" }, { label: "Pencarian" }]} />
        <h1 className="mt-2 flex items-center gap-2 font-heading text-xl font-semibold">
          <Search className="size-5 text-teal" aria-hidden />
          Cari file
        </h1>
        <SearchFilters
          key={`${params.q}|${params.bucket}|${params.type}`}
          bucketNames={bucketNames}
          initialQuery={params.q}
          initialBucket={params.bucket}
          initialType={params.type}
        />
      </header>
      <section aria-label="Hasil pencarian" aria-live="polite" className="flex-1 overflow-auto">
        <SearchResults result={result} params={params} />
      </section>
      <StatusBar>
        <span>{result.total} hasil</span>
        {params.q && <span>Kata kunci: “{params.q}” (tidak peka huruf besar/kecil)</span>}
      </StatusBar>
    </>
  );
}
