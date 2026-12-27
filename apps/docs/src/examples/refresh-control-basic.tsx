"use client";

import { RefreshControl } from "glowyx-ui";
import { useState } from "react";

export default function RefreshControlBasic() {
  const [updatedAt, setUpdatedAt] = useState(() => Date.now() - 3 * 60_000);

  return (
    <RefreshControl
      updatedAt={updatedAt}
      staleAfter={600}
      locale="en-US"
      onRefresh={async () => {
        // Your own request goes here.
        await new Promise((done) => setTimeout(done, 800));
        setUpdatedAt(Date.now());
      }}
    />
  );
}
