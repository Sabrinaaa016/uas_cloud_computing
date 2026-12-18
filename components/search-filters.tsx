"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Button } from "./ui";
import { FILE_TYPES, FILE_TYPE_LABEL, type FileType } from "@/lib/constants";

interface SearchFiltersProps {
  bucketNames: string[];
  initialQuery: string;
  initialBucket: string;
  initialType: FileType | "";
}

const FIELD = "h-8 rounded-md border border-line bg-elev px-2 text-sm text-fg focus:border-teal focus:outline-none";

export function SearchFilters({ bucketNames, initialQuery, initialBucket, initialType }: SearchFiltersProps) {
  const router = useRouter();
  const [query, setQuery] = useState<string>(initialQuery);
  const [bucket, setBucket] = useState<string>(initialBucket);
  const [type, setType] = useState<FileType | "">(initialType);
  const queryId = useId();
  const bucketId = useId();
  const typeId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (bucket) params.set("bucket", bucket);
    if (type) params.set("type", type);
    const qs = params.toString();
    router.push(qs ? `/search?${qs}` : "/search");
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="mt-3 flex flex-wrap items-end gap-2">
      <div className="flex min-w-72 flex-1 flex-col gap-1">
        <label htmlFor={queryId} className="text-xs text-muted">
          Nama file (boleh beberapa kata)
        </label>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            id={queryId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="mis. nilai semester"
            maxLength={100}
            className={`${FIELD} w-full pl-8`}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={bucketId} className="text-xs text-muted">
          Bucket
        </label>
        <select id={bucketId} value={bucket} onChange={(e) => setBucket(e.target.value)} className={`${FIELD} w-52`}>
          <option value="">Semua bucket</option>
          {bucketNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={typeId} className="text-xs text-muted">
          Tipe file
        </label>
        <select id={typeId} value={type} onChange={(e) => setType(e.target.value as FileType | "")} className={`${FIELD} w-52`}>
          <option value="">Semua tipe</option>
          {FILE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.toUpperCase()} — {FILE_TYPE_LABEL[t]}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" variant="primary">
        <Search className="size-4" aria-hidden />
        Cari
      </Button>
    </form>
  );
}
