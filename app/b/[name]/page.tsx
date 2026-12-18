import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BucketView } from "@/components/bucket-view";
import { getBucketContents } from "@/lib/queries";

interface PageProps {
  params: Promise<{ name: string }>;
  searchParams: Promise<{ folder?: string | string[] }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return { title: decodeURIComponent((await params).name) };
}

export default async function BucketPage({ params, searchParams }: PageProps) {
  const { name } = await params;
  const { folder } = await searchParams;
  const folderName = typeof folder === "string" && folder.length > 0 ? folder : null;

  const contents = await getBucketContents(decodeURIComponent(name), folderName);
  if (!contents) notFound();

  // key: reset state (mode tampilan, dialog) saat berpindah bucket/folder.
  return <BucketView key={`${name}/${folderName ?? ""}`} contents={contents} />;
}
