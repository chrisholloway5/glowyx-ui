"use client";

import { AnchoredToaster, Button, useAnchoredToast, useCopy } from "glowyx-ui";
import { LinkIcon } from "lucide-react";

export default function AnchoredToastBasic() {
  const { anchorRef, show } = useAnchoredToast<HTMLButtonElement>();
  const { copy } = useCopy();

  async function copyLink() {
    const copied = await copy("https://example.com/plans/summer");
    if (copied) show("Link copied", { tone: "success" });
    else show("Not copied", { tone: "error" });
  }

  return (
    <>
      <Button ref={anchorRef} variant="outline" onClick={copyLink}>
        <LinkIcon aria-hidden="true" />
        Copy link
      </Button>
      {/* Once in your app, in the root layout. */}
      <AnchoredToaster />
    </>
  );
}
