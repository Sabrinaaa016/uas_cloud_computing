"use client";

import { HardDrive, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { BucketIcon } from "./bucket-visual";
import { ConfirmDialog } from "./confirm-dialog";
import { EmptyState, ExplorerHeader, StatusBar, TABLE, type ViewMode } from "./explorer-chrome";
import { NameDialog } from "./name-dialog";
import { Button, IconButton } from "./ui";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { BUCKET_NAME_HINT, BUCKET_NAME_PATTERN } from "@/lib/constants";
import { formatBytes, formatDate } from "@/lib/format";
import type { BucketSummary } from "@/lib/queries";

export function BucketListView({ buckets }: { buckets: BucketSummary[] }) {
  const router = useRouter();
  const [view, setView] = useState<ViewMode>("list");
  const [isCreateOpen, setCreateOpen] = useState<boolean>(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<BucketSummary | null>(null);
  const [isPending, setPending] = useState<boolean>(false);

  const totalFiles = buckets.reduce((sum, b) => sum + b.fileCount, 0);
  const totalSize = buckets.reduce((sum, b) => sum + b.totalSize, 0);

  async function handleCreate({ name, description }: { name: string; description: string }) {
    setPending(true);
    setCreateError(null);
    try {
      await apiRequest("/api/buckets", { method: "POST", body: { name, description } });
      toast.success(`Bucket "${name}" dibuat.`);
      setCreateOpen(false);
      router.refresh();
    } catch (error) {
      setCreateError(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    if (!toDelete) return;
    setPending(true);
    try {
      await apiRequest(`/api/buckets/${toDelete.name}`, { method: "DELETE" });
      toast.success(`Bucket "${toDelete.name}" dihapus.`);
      setToDelete(null);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <ExplorerHeader
        crumbs={[{ label: "Bucket Storage" }, { label: "Semua bucket" }]}
        title="Semua bucket"
        subtitle="Kelola bucket penyimpanan dokumen institusi."
        view={view}
        onViewChange={setView}
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setCreateError(null);
              setCreateOpen(true);
            }}
          >
            <Plus className="size-4" aria-hidden />
            Bucket baru
          </Button>
        }
      />

      <section aria-label="Daftar bucket" className="flex-1 overflow-auto">
        {buckets.length === 0 ? (
          <EmptyState
            icon={<HardDrive className="size-10" aria-hidden />}
            title="Belum ada bucket"
            description="Buat bucket baru untuk mulai menyimpan dokumen."
          />
        ) : view === "list" ? (
          <table className={TABLE.table}>
            <thead className={TABLE.head}>
              <tr>
                <th className={`${TABLE.th} w-[26%]`}>Nama</th>
                <th className={TABLE.th}>Fungsi</th>
                <th className={`${TABLE.th} w-36`}>Isi</th>
                <th className={`${TABLE.th} w-24 text-right`}>Ukuran</th>
                <th className={`${TABLE.th} w-44`}>Dibuat</th>
                <th className={`${TABLE.th} w-14`}>
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((bucket) => (
                <tr key={bucket.id} className={TABLE.row}>
                  <td className={TABLE.td}>
                    <Link href={`/b/${bucket.name}`} className="flex items-center gap-2 rounded font-medium hover:text-teal">
                      <BucketIcon name={bucket.name} size="sm" />
                      <span className="truncate">{bucket.name}</span>
                    </Link>
                  </td>
                  <td className={`${TABLE.td} text-muted`}>{bucket.description || "—"}</td>
                  <td className={`${TABLE.td} text-muted`}>
                    {bucket.folderCount} folder · {bucket.fileCount} file
                  </td>
                  <td className={`${TABLE.td} text-right tabular-nums text-muted`}>{formatBytes(bucket.totalSize)}</td>
                  <td className={`${TABLE.td} text-muted`}>{formatDate(bucket.createdAt)}</td>
                  <td className="px-2 text-right">
                    <IconButton aria-label={`Hapus bucket ${bucket.name}`} tone="danger" onClick={() => setToDelete(bucket)}>
                      <Trash2 className="size-4" aria-hidden />
                    </IconButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3 p-5">
            {buckets.map((bucket) => (
              <li key={bucket.id} className="group relative rounded-lg border border-line bg-bg p-4 shadow-soft hover:border-teal/60">
                <Link href={`/b/${bucket.name}`} className="flex flex-col gap-3 rounded">
                  <BucketIcon name={bucket.name} size="lg" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{bucket.name}</p>
                    <p className="truncate text-xs text-muted">{bucket.description || "—"}</p>
                    <p className="mt-2 text-xs text-muted">
                      {bucket.folderCount} folder · {bucket.fileCount} file · {formatBytes(bucket.totalSize)}
                    </p>
                  </div>
                </Link>
                <IconButton
                  aria-label={`Hapus bucket ${bucket.name}`}
                  tone="danger"
                  className="absolute top-2 right-2"
                  onClick={() => setToDelete(bucket)}
                >
                  <Trash2 className="size-4" aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <StatusBar>
        <span>{buckets.length} bucket</span>
        <span>{totalFiles} file</span>
        <span>{formatBytes(totalSize)} terpakai</span>
      </StatusBar>

      <NameDialog
        isOpen={isCreateOpen}
        title="Buat bucket baru"
        label="Nama bucket"
        hint={BUCKET_NAME_HINT}
        placeholder="bucket-penelitian"
        pattern={BUCKET_NAME_PATTERN}
        submitLabel="Buat bucket"
        hasDescription
        isPending={isPending}
        serverError={createError}
        onSubmit={handleCreate}
        onClose={() => setCreateOpen(false)}
      />
      <ConfirmDialog
        isOpen={toDelete !== null}
        title="Hapus bucket?"
        description={
          <>
            Bucket <strong className="text-fg">{toDelete?.name}</strong> beserta {toDelete?.folderCount ?? 0} folder dan{" "}
            {toDelete?.fileCount ?? 0} file di dalamnya akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
          </>
        }
        confirmLabel="Hapus bucket"
        isPending={isPending}
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
