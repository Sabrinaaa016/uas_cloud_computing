import { ChevronLeft, ChevronRight, Download, SearchX } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState, TABLE } from "./explorer-chrome";
import { FileIcon } from "./file-icon";
import { BucketIcon } from "./bucket-visual";
import { FILE_TYPE_LABEL, PAGE_SIZE } from "@/lib/constants";
import { formatBytes, formatDate } from "@/lib/format";
import type { SearchResult } from "@/lib/queries";
import type { SearchParams } from "@/lib/validation";
import { cn } from "@/lib/cn";

function pageHref(params: SearchParams, page: number): string {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.bucket) qs.set("bucket", params.bucket);
  if (params.type) qs.set("type", params.type);
  if (page > 1) qs.set("page", String(page));
  const s = qs.toString();
  return s ? `/search?${s}` : "/search";
}

/** Tautan lokasi file (bucket / folder) agar pengguna bisa membuka tempat file disimpan. */
function locationHref(bucket: string, folder: string | null): string {
  return folder ? `/b/${bucket}?folder=${encodeURIComponent(folder)}` : `/b/${bucket}`;
}

export function SearchResults({ result, params }: { result: SearchResult; params: SearchParams }) {
  if (result.total === 0) {
    return (
      <EmptyState
        icon={<SearchX className="size-10" aria-hidden />}
        title="File tidak ditemukan"
        description={
          params.q
            ? `Tidak ada file yang namanya memuat "${params.q}" dengan filter yang dipilih. Coba kata kunci lain.`
            : "Belum ada file yang cocok dengan filter yang dipilih."
        }
      />
    );
  }

  const from = (result.page - 1) * PAGE_SIZE + 1;
  const to = from + result.items.length - 1;

  return (
    <>
      <table className={TABLE.table}>
        <thead className={TABLE.head}>
          <tr>
            <th className={TABLE.th}>Nama</th>
            <th className={`${TABLE.th} w-[24%]`}>Lokasi</th>
            <th className={`${TABLE.th} w-36`}>Tipe</th>
            <th className={`${TABLE.th} w-24 text-right`}>Ukuran</th>
            <th className={`${TABLE.th} w-44`}>Diubah</th>
            <th className={`${TABLE.th} w-14`}>
              <span className="sr-only">Aksi</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {result.items.map((file) => (
            <tr key={file.id} className={TABLE.row}>
              <td className={TABLE.td}>
                <span className="flex items-center gap-2">
                  <FileIcon type={file.type} />
                  <span className="truncate" title={file.name}>
                    {file.name}
                  </span>
                </span>
              </td>
              <td className={TABLE.td}>
                <Link
                  href={locationHref(file.bucketName, file.folderName)}
                  className="flex items-center gap-1.5 rounded text-muted hover:text-teal"
                >
                  <BucketIcon name={file.bucketName} size="sm" />
                  <span className="truncate">
                    {file.bucketName}
                    {file.folderName && ` / ${file.folderName}`}
                  </span>
                </Link>
              </td>
              <td className={`${TABLE.td} text-muted`}>{FILE_TYPE_LABEL[file.type]}</td>
              <td className={`${TABLE.td} text-right tabular-nums text-muted`}>{formatBytes(file.size)}</td>
              <td className={`${TABLE.td} text-muted`}>{formatDate(file.createdAt)}</td>
              <td className="px-2 text-right">
                <a
                  href={`/api/files/${file.id}/download`}
                  aria-label={`Unduh ${file.name}`}
                  title={`Unduh ${file.name}`}
                  className="inline-flex size-7 items-center justify-center rounded-md text-muted hover:bg-row-hover hover:text-teal"
                >
                  <Download className="size-4" aria-hidden />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <nav aria-label="Paginasi hasil" className="flex items-center justify-between px-6 py-3 text-sm text-muted">
        <span>
          Menampilkan {from}–{to} dari {result.total} file
        </span>
        <span className="flex items-center gap-1">
          <PageLink href={pageHref(params, result.page - 1)} isDisabled={result.page <= 1} label="Halaman sebelumnya">
            <ChevronLeft className="size-4" aria-hidden />
          </PageLink>
          {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((page) => (
            <Link
              key={page}
              href={pageHref(params, page)}
              aria-label={`Halaman ${page}`}
              aria-current={page === result.page ? "page" : undefined}
              className={cn(
                "inline-flex size-7 items-center justify-center rounded-md tabular-nums",
                page === result.page ? "bg-teal-soft font-medium text-teal" : "hover:bg-row-hover hover:text-fg",
              )}
            >
              {page}
            </Link>
          ))}
          <PageLink href={pageHref(params, result.page + 1)} isDisabled={result.page >= result.pageCount} label="Halaman berikutnya">
            <ChevronRight className="size-4" aria-hidden />
          </PageLink>
        </span>
      </nav>
    </>
  );
}

function PageLink({ href, isDisabled, label, children }: { href: string; isDisabled: boolean; label: string; children: ReactNode }) {
  if (isDisabled) {
    return (
      <span aria-disabled="true" aria-label={label} className="inline-flex size-7 items-center justify-center rounded-md opacity-40">
        {children}
      </span>
    );
  }
  return (
    <Link href={href} aria-label={label} className="inline-flex size-7 items-center justify-center rounded-md hover:bg-row-hover hover:text-fg">
      {children}
    </Link>
  );
}
