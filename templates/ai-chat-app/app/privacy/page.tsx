import { SidebarTrigger } from "glowyx-ui";
import { LegalPage } from "@/components/legal-page/legal-page";
import { privacy } from "@/content/privacy";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.privacy);

export default function Privacy() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-5xl flex-1 flex-col lg:pe-4">
      <div className="flex min-h-14 items-center px-2 lg:px-1">
        <SidebarTrigger label="Conversations and pages" className="print:hidden" />
      </div>
      <LegalPage
        {...privacy}
        className="flex-1 rounded-t-2xl bg-background py-8! sm:py-12! [&_:is(h1,h2)]:font-extrabold"
      />
    </main>
  );
}
