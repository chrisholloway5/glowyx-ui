"use client";

import { SaveClash } from "glowyx-ui";
import { useState } from "react";

export default function SaveClashBasic() {
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <SaveClash
        their={{ name: "Ben" }}
        fields={[
          { name: "due", label: "Due date", base: "10 May", mine: "12 May", theirs: "14 May" },
          { name: "owner", label: "Owner", base: "Ana", mine: "Mia", theirs: "Ben" },
        ]}
        onResolve={(values) => setSaved(JSON.stringify(values))}
        onCancel={() => setSaved("Nothing saved")}
      />
      {saved && <p className="m-0 text-muted-foreground text-sm">{saved}</p>}
    </div>
  );
}
