"use client";

import {
  Button,
  downloadQrCode,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  QrCode,
} from "glowyx-ui";
import { DownloadIcon } from "lucide-react";
import { useState } from "react";

export default function QrCodeDownload() {
  const [link, setLink] = useState("https://example.com/events/open-day");

  return (
    <div className="flex w-full max-w-lg flex-wrap items-start gap-6">
      <QrCode
        value={link}
        label="Preview of the code"
        errorLabel={link ? undefined : "Type a link first."}
      />
      <div className="grid min-w-0 flex-1 basis-56 gap-4">
        <Field>
          <FieldLabel>Link</FieldLabel>
          <Input value={link} maxLength={1000} onChange={(event) => setLink(event.target.value)} />
          <FieldDescription>A short link makes a code that is easy to read.</FieldDescription>
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!link}
            onClick={() => downloadQrCode(link, { name: "open-day" })}
          >
            <DownloadIcon aria-hidden="true" />
            PNG
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!link}
            onClick={() => downloadQrCode(link, { type: "svg", name: "open-day" })}
          >
            <DownloadIcon aria-hidden="true" />
            SVG for print
          </Button>
        </div>
      </div>
    </div>
  );
}
