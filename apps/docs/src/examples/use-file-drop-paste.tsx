"use client";

import {
  Button,
  Field,
  FieldLabel,
  Image,
  Textarea,
  useAnnounce,
  useFileDrop,
  useObjectUrl,
} from "glowyx-ui";
import { ImagePlus } from "lucide-react";
import { useRef, useState } from "react";

function Picture({ file }: { file: File }) {
  return (
    <Image src={useObjectUrl(file)} alt={file.name} ratio="wide" frame="line" className="w-40" />
  );
}

export default function UseFileDropPaste() {
  const [picture, setPicture] = useState<File | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { announce, region } = useAnnounce();

  function add(file: File | undefined) {
    if (!file) return;
    setPicture(file);
    announce(`Picture added: ${file.name}`);
  }

  const { over } = useFileDrop(area, {
    accept: "image/*",
    multiple: false,
    paste: true,
    onFiles: ([file]) => add(file),
  });

  return (
    <div
      ref={area}
      className={`relative flex w-full max-w-md flex-col items-start gap-3 rounded-lg border p-4 ${
        over ? "border-primary bg-primary/10" : "border-border"
      }`}
    >
      <Field className="w-full">
        <FieldLabel>What went wrong?</FieldLabel>
        <Textarea placeholder="Write, or paste a screenshot" />
      </Field>
      {picture && <Picture file={picture} />}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
          <ImagePlus aria-hidden="true" />
          {picture ? "Choose another picture" : "Add a picture"}
        </Button>
        {picture && (
          <Button variant="ghost" size="sm" onClick={() => setPicture(null)}>
            Remove it
          </Button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          add(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {region}
    </div>
  );
}
