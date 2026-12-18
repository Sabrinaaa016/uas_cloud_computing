import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { Sidebar } from "@/components/sidebar";
import { ThemeProvider } from "@/components/theme-provider";
import { AppToaster } from "@/components/app-toaster";
import { getBucketSummaries } from "@/lib/queries";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk" });

export const metadata: Metadata = {
  title: { default: "Bucket Storage Kampus", template: "%s · Bucket Storage" },
  description: "Simulasi penyimpanan cloud (bucket, folder, file) untuk institusi pendidikan.",
};

// Data selalu terbaru (metadata berubah setiap upload/hapus).
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const buckets = await getBucketSummaries();
  return (
    <html lang="id" suppressHydrationWarning className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="antialiased">
        <ThemeProvider>
          <div className="flex h-screen min-w-[1024px] overflow-hidden">
            <Sidebar buckets={buckets.map((b) => ({ name: b.name, fileCount: b.fileCount }))} />
            <main className="flex min-w-0 flex-1 flex-col bg-panel">{children}</main>
          </div>
          <AppToaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
