"use client";

import {
  Button,
  FloatingCard,
  FloatingCardActions,
  FloatingCardClose,
  FloatingCardDescription,
  FloatingCardTitle,
} from "glowyx-ui";
import { useState } from "react";

export default function FloatingCardRemembered() {
  const [version, setVersion] = useState(4);

  return (
    <div className="relative flex min-h-72 w-full max-w-2xl flex-col items-start gap-3 rounded-lg border border-border bg-background p-4">
      <p className="text-muted-foreground text-sm">
        Close the card and load the page again: it stays away until the next version.
      </p>
      <Button variant="outline" size="sm" onClick={() => setVersion(version + 1)}>
        Release version {version + 1}
      </Button>
      <FloatingCard
        strategy="absolute"
        defaultOpen
        rememberAs="release-notes"
        version={version}
        closeOnAction
        // Open again for the new version, as it would be on the next visit.
        key={version}
      >
        <FloatingCardTitle>Version {version} is here</FloatingCardTitle>
        <FloatingCardDescription>Search finds words in attachments too.</FloatingCardDescription>
        <FloatingCardActions>
          <Button size="sm" variant="secondary">
            Read the notes
          </Button>
        </FloatingCardActions>
        <FloatingCardClose />
      </FloatingCard>
    </div>
  );
}
