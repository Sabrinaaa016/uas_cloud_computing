import { BucketListView } from "@/components/bucket-list-view";
import { getBucketSummaries } from "@/lib/queries";

export default async function HomePage() {
  const buckets = await getBucketSummaries();
  return <BucketListView buckets={buckets} />;
}
