import { FloatingButton } from "glowyx-ui";
import { MessageCircleIcon, PencilIcon } from "lucide-react";

export default function SpeedDialSingle() {
  return (
    <div className="relative h-56 w-full max-w-md rounded-lg border border-border">
      <FloatingButton strategy="absolute" shape="pill">
        <PencilIcon aria-hidden="true" />
        Write
      </FloatingButton>
      <FloatingButton
        strategy="absolute"
        position="bottom-start"
        variant="surface"
        aria-label="Chat with us"
        render={<a href="#chat" />}
      >
        <MessageCircleIcon aria-hidden="true" />
      </FloatingButton>
    </div>
  );
}
