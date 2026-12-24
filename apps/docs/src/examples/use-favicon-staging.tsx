"use client";

import { Label, Switch, useFavicon } from "glowyx-ui";
import { useState } from "react";

// Yours is a file: "/icon-staging.svg".
const staging = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#b45309"/><path d="M9 22 16 9l7 13z" fill="#fff"/></svg>',
)}`;

export default function UseFaviconStaging() {
  const [isStaging, setIsStaging] = useState(false);
  useFavicon({ href: isStaging ? staging : undefined });

  return (
    <Label>
      <Switch checked={isStaging} onCheckedChange={setIsStaging} />
      Show the icon of the test system
    </Label>
  );
}
