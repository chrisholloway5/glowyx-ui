import { Suspense } from "react";
import { ChatView, ChatWaiting } from "@/components/chat-view";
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
