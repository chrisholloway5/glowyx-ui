"use client";

import { BackLink, Badge } from "glowyx-ui";
import { useState } from "react";

export default function BackLinkFilters() {
  const [way, setWay] = useState<"history" | "link">();
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3 text-sm">
      <BackLink
        href="/customers"
        onNavigate={(way, event) => {
          // Only here, to stay on this page. In your app leave it out.
          event.preventDefault();
          setWay(way);
        }}
      >
        Back to Customers
      </BackLink>
      <p className="text-muted-foreground">
        From <code>/customers?country=pt&amp;page=3</code> it goes back to page 3. From a search
        engine it opens <code>/customers</code>.
      </p>
      <p aria-live="polite">
        {way && (
          <>
            You came from elsewhere, so it is followed as a <Badge variant="secondary">{way}</Badge>
          </>
        )}
      </p>
    </div>
  );
}
