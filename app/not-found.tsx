import { SearchX } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <SearchX className="size-10 text-muted" aria-hidden />
      <h1 className="font-heading text-xl font-semibold">Tidak ditemukan</h1>
      <p className="text-sm text-muted">Bucket atau folder yang Anda buka tidak ada atau sudah dihapus.</p>
      <Link href="/" className="text-sm text-teal hover:underline">
        Kembali ke semua bucket
      </Link>
    </div>
  );
}
