"use client";

import { Download, FolderOpen, FolderPlus, Loader2, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { BucketIcon } from "./bucket-visual";
import { ConfirmDialog } from "./confirm-dialog";
import { DropOverlay } from "./drop-overlay";
import { EmptyState, ExplorerHeader, StatusBar, TABLE, type Crumb, type ViewMode } from "./explorer-chrome";
import { FileIcon, FolderIcon } from "./file-icon";
import { NameDialog } from "./name-dialog";
import { UploadSummary } from "./upload-summary";
import { Button, IconButton } from "./ui";
import { useFileUpload, type UploadResult } from "@/hooks/use-file-upload";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { ACCEPT_ATTR, FILE_TYPE_LABEL, FOLDER_NAME_HINT, FOLDER_NAME_PATTERN, MAX_FILE_SIZE_LABEL } from "@/lib/constants";
import { formatBytes, formatDate } from "@/lib/format";
import type { BucketContents, FileItem, FolderItem } from "@/lib/queries";

export function BucketView({ contents }: { contents: BucketContents }) {
  const { bucket, folder, folders, files } = contents;
  const router = useRouter();
  const [view, setView] = useState<ViewMode>("list");
  const [isFolderDialogOpen, setFolderDialogOpen] = useState<boolean>(false);
  const [folderError, setFolderError] = useState<string | null>(null);
  const [folderToDelete, setFolderToDelete] = useState<FolderItem | null>(null);
  const [fileToDelete, setFileToDelete] = useState<FileItem | null>(null);
  const [uploadResults, setUploadResults] = useState<UploadResult[] | null>(null);
  const [isPending, setPending] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const bucketHref = `/b/${bucket.name}`;
  const crumbs: Crumb[] = [
    { label: "Semua bucket", href: "/" },
    { label: bucket.name, href: bucketHref },
    ...(folder ? [{ label: folder.name }] : []),
  ];
  const folderHref = (name: string) => `${bucketHref}?folder=${encodeURIComponent(name)}`;
  const totalSize = files.reduce((sum, f) => sum + f.size, 0);
  const isEmpty = folders.length === 0 && files.length === 0;
  const targetLabel = folder ? `${bucket.name} / ${folder.name}` : bucket.name;

  const { upload, progress, isUploading } = useFileUpload(
    { bucket: bucket.name, folderId: folder?.id ?? null },
    (results) => {
      const successCount = results.filter((r) => r.isSuccess).length;
      const failedCount = results.length - successCount;
      if (failedCount === 0) toast.success(`${successCount} file berhasil diunggah.`);
      else if (successCount === 0) toast.error(`${failedCount} file gagal diunggah.`);
      else toast.warning(`${successCount} berhasil, ${failedCount} gagal diunggah.`);
      setUploadResults(results);
      if (successCount > 0) router.refresh();
    },
  );

  function handleFileInput(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = ""; // agar file yang sama bisa dipilih lagi
    void upload(selected);
  }

  async function handleDeleteFile() {
    if (!fileToDelete) return;
    setPending(true);
    try {
      await apiRequest(`/api/files/${fileToDelete.id}`, { method: "DELETE" });
      toast.success(`File "${fileToDelete.name}" dihapus.`);
      setFileToDelete(null);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  async function handleCreateFolder({ name }: { name: string }) {
    setPending(true);
    setFolderError(null);
    try {
      await apiRequest(`/api/buckets/${bucket.name}/folders`, { method: "POST", body: { name } });
      toast.success(`Folder "${name}" dibuat.`);
      setFolderDialogOpen(false);
      router.refresh();
    } catch (error) {
      setFolderError(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  async function handleDeleteFolder() {
    if (!folderToDelete) return;
    setPending(true);
    try {
      await apiRequest(`/api/folders/${folderToDelete.id}`, { method: "DELETE" });
      toast.success(`Folder "${folderToDelete.name}" dihapus.`);
      setFolderToDelete(null);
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
        crumbs={crumbs}
        title={
          <>
            {folder ? <FolderIcon /> : <BucketIcon name={bucket.name} />}
            <span className="truncate">{folder ? folder.name : bucket.name}</span>
          </>
        }
        subtitle={folder ? `Folder di ${bucket.name}` : bucket.description || undefined}
        view={view}
        onViewChange={setView}
        actions={
          <>
            {progress && (
              <span role="status" className="flex items-center gap-1.5 text-sm text-muted">
                <Loader2 className="size-4 animate-spin text-teal" aria-hidden />
                Mengunggah {progress.done}/{progress.total}…
              </span>
            )}
            {!folder && (
              <Button
                onClick={() => {
                  setFolderError(null);
                  setFolderDialogOpen(true);
                }}
              >
                <FolderPlus className="size-4" aria-hidden />
                Folder baru
              </Button>
            )}
            <Button variant="primary" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
              <Upload className="size-4" aria-hidden />
              Unggah file
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ACCEPT_ATTR}
              onChange={handleFileInput}
              className="hidden"
              aria-hidden
              tabIndex={-1}
            />
          </>
        }
      />

      <section aria-label={`Isi ${folder ? `folder ${folder.name}` : `bucket ${bucket.name}`}`} className="flex-1 overflow-auto">
        {isEmpty ? (
          <EmptyState
            icon={<FolderOpen className="size-10" aria-hidden />}
            title={folder ? "Folder masih kosong" : "Bucket masih kosong"}
            description={`Seret file ke jendela ini atau klik "Unggah file". Format PDF, DOCX, XLSX, JPG, maks. ${MAX_FILE_SIZE_LABEL}.`}
          />
        ) : view === "list" ? (
          <table className={TABLE.table}>
            <thead className={TABLE.head}>
              <tr>
                <th className={TABLE.th}>Nama</th>
                <th className={`${TABLE.th} w-40`}>Tipe</th>
                <th className={`${TABLE.th} w-28 text-right`}>Ukuran</th>
                <th className={`${TABLE.th} w-44`}>Diubah</th>
                <th className={`${TABLE.th} w-24`}>
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {folders.map((item) => (
                <tr key={item.id} className={TABLE.row}>
                  <td className={TABLE.td}>
                    <Link href={folderHref(item.name)} className="flex items-center gap-2 rounded hover:text-teal">
                      <FolderIcon />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  </td>
                  <td className={`${TABLE.td} text-muted`}>Folder · {item.fileCount} file</td>
                  <td className={`${TABLE.td} text-right tabular-nums text-muted`}>{formatBytes(item.totalSize)}</td>
                  <td className={`${TABLE.td} text-muted`}>{formatDate(item.createdAt)}</td>
                  <td className="px-2 text-right">
                    <IconButton aria-label={`Hapus folder ${item.name}`} tone="danger" onClick={() => setFolderToDelete(item)}>
                      <Trash2 className="size-4" aria-hidden />
                    </IconButton>
                  </td>
                </tr>
              ))}
              {files.map((file) => (
                <tr key={file.id} className={TABLE.row}>
                  <td className={TABLE.td}>
                    <span className="flex items-center gap-2">
                      <FileIcon type={file.type} />
                      <span className="truncate" title={file.name}>
                        {file.name}
                      </span>
                    </span>
                  </td>
                  <td className={`${TABLE.td} text-muted`}>{FILE_TYPE_LABEL[file.type]}</td>
                  <td className={`${TABLE.td} text-right tabular-nums text-muted`}>{formatBytes(file.size)}</td>
                  <td className={`${TABLE.td} text-muted`}>{formatDate(file.createdAt)}</td>
                  <td className="px-2 text-right">
                    <span className="inline-flex gap-0.5">
                      <a
                        href={`/api/files/${file.id}/download`}
                        aria-label={`Unduh ${file.name}`}
                        title={`Unduh ${file.name}`}
                        className="inline-flex size-7 items-center justify-center rounded-md text-muted hover:bg-row-hover hover:text-teal"
                      >
                        <Download className="size-4" aria-hidden />
                      </a>
                      <IconButton aria-label={`Hapus ${file.name}`} tone="danger" onClick={() => setFileToDelete(file)}>
                        <Trash2 className="size-4" aria-hidden />
                      </IconButton>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2 p-5">
            {folders.map((item) => (
              <li key={item.id} className="group relative">
                <Link
                  href={folderHref(item.name)}
                  className="flex flex-col items-center gap-2 rounded-lg p-3 text-center hover:bg-row-hover"
                >
                  <FolderIcon large />
                  <span className="w-full truncate text-sm">{item.name}</span>
                  <span className="text-xs text-muted">{item.fileCount} file</span>
                </Link>
                <IconButton
                  aria-label={`Hapus folder ${item.name}`}
                  tone="danger"
                  className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 focus:opacity-100"
                  onClick={() => setFolderToDelete(item)}
                >
                  <Trash2 className="size-4" aria-hidden />
                </IconButton>
              </li>
            ))}
            {files.map((file) => (
              <li key={file.id} className="group relative flex flex-col items-center gap-2 rounded-lg p-3 text-center hover:bg-row-hover">
                <FileIcon type={file.type} large />
                <span className="w-full truncate text-sm" title={file.name}>
                  {file.name}
                </span>
                <span className="text-xs text-muted">{formatBytes(file.size)}</span>
                <span className="absolute top-1 right-1 flex gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100">
                  <a
                    href={`/api/files/${file.id}/download`}
                    aria-label={`Unduh ${file.name}`}
                    title={`Unduh ${file.name}`}
                    className="inline-flex size-7 items-center justify-center rounded-md text-muted hover:bg-row-hover hover:text-teal"
                  >
                    <Download className="size-4" aria-hidden />
                  </a>
                  <IconButton aria-label={`Hapus ${file.name}`} tone="danger" onClick={() => setFileToDelete(file)}>
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <StatusBar>
        {!folder && <span>{folders.length} folder</span>}
        <span>{files.length} file</span>
        <span>{formatBytes(totalSize)}</span>
      </StatusBar>

      <NameDialog
        isOpen={isFolderDialogOpen}
        title={`Folder baru di ${bucket.name}`}
        label="Nama folder"
        hint={FOLDER_NAME_HINT}
        placeholder="Data_Mahasiswa"
        pattern={FOLDER_NAME_PATTERN}
        submitLabel="Buat folder"
        isPending={isPending}
        serverError={folderError}
        onSubmit={handleCreateFolder}
        onClose={() => setFolderDialogOpen(false)}
      />
      <ConfirmDialog
        isOpen={folderToDelete !== null}
        title="Hapus folder?"
        description={
          <>
            Folder <strong className="text-fg">{folderToDelete?.name}</strong> beserta {folderToDelete?.fileCount ?? 0} file di
            dalamnya akan dihapus permanen.
          </>
        }
        confirmLabel="Hapus folder"
        isPending={isPending}
        onConfirm={handleDeleteFolder}
        onClose={() => setFolderToDelete(null)}
      />
      <ConfirmDialog
        isOpen={fileToDelete !== null}
        title="Hapus file?"
        description={
          <>
            File <strong className="text-fg">{fileToDelete?.name}</strong> akan dihapus permanen dari Storage.
          </>
        }
        confirmLabel="Hapus file"
        isPending={isPending}
        onConfirm={handleDeleteFile}
        onClose={() => setFileToDelete(null)}
      />
      <UploadSummary results={uploadResults} targetLabel={targetLabel} onClose={() => setUploadResults(null)} />
      <DropOverlay targetLabel={targetLabel} isDisabled={isUploading} onFiles={(dropped) => void upload(dropped)} />
    </>
  );
}
