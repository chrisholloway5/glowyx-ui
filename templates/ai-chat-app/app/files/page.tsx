import { Suspense } from "react";
import { AllFiles, FilesView } from "@/components/file-view";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.files);

export default function Files() {
  return (
    <Suspense fallback={<AllFiles />}>
      <FilesView />
    </Suspense>
  );
}
