import { PageBody } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";

// Shown the moment you click to another page of a brand (it's prefetched), while that page's data loads.
// The brand's sidebar stays: this only fills the page area.
export default function Loading() {
  return (
    <PageBody>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-80 max-w-full" />
      <Skeleton className="h-72 rounded-2xl" />
    </PageBody>
  );
}
