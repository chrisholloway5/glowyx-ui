import { SidebarTrigger } from "glowyx-ui";
import type { Metadata } from "next";
import { NotFound } from "@/components/not-found";
import { text } from "@/components/not-found-page/not-found-page-data";

export const metadata: Metadata = { title: text.title };

export default function NotFoundView() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-5xl flex-1 flex-col lg:pe-4">
      <div className="flex min-h-14 items-center px-2 lg:px-1">
        <SidebarTrigger label="Conversations and pages" className="print:hidden" />
      </div>
      <div className="flex-1 rounded-t-2xl bg-background">
        <NotFound />
      </div>
    </main>
  );
}
