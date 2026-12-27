import { Suspense } from "react";
import { ChatView } from "@/components/chat-view";
import { ChatWaiting } from "@/components/chat-waiting";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.chat);

export default function ChatPage() {
  return (
    <Suspense fallback={<ChatWaiting />}>
      <ChatView />
    </Suspense>
  );
}
