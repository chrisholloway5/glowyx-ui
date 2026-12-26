import { AllChats } from "@/components/all-chats";
import { SheetPage } from "@/components/sheet-page";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.chats);

export default function Chats() {
  return (
    <SheetPage
      title={pages.chats.title}
      intro="Kept by this browser and by nobody else. Another device knows nothing of them."
    >
      <AllChats />
    </SheetPage>
  );
}
