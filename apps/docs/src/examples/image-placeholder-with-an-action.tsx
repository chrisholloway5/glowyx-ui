"use client";

import { Button, ImagePlaceholder } from "glowyx-ui";
import { ImagePlusIcon } from "lucide-react";
import { useRef, useState } from "react";

export default function ImagePlaceholderWithAnAction() {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");

  return (
    <div className="w-full max-w-lg">
      <ImagePlaceholder tone="outline" ratio="video">
        {name ? `${name} is chosen` : "This event has no cover yet"}
        <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
          <ImagePlusIcon /> {name ? "Choose another" : "Add a picture"}
        </Button>
      </ImagePlaceholder>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        aria-label="Cover picture"
        onChange={(event) => setName(event.currentTarget.files?.[0]?.name ?? "")}
      />
    </div>
  );
}
