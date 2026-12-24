"use client";

import { InlineEdit } from "glowyx-ui";
import { useState } from "react";

export default function InlineEditBasic() {
  const [title, setTitle] = useState("Garden plans for spring");
  return (
    <div className="w-full max-w-sm">
      <InlineEdit label="title" value={title} onValueChange={setTitle} placeholder="Add a title" />
      <p className="mt-1 text-muted-foreground text-sm">Changed on 3 December by Ines</p>
    </div>
  );
}
