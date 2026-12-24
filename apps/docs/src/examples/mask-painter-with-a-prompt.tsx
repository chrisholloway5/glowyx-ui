"use client";

import {
  MaskPainter,
  type MaskPainterHandle,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";
import { useRef, useState } from "react";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is a file or an address.
const room = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
<path fill="#e9e1d3" d="M0 0h1200v800H0z"/><path fill="#c9a983" d="M0 610h1200v190H0z"/><path fill="#b8946b" d="M0 610h1200v10H0z"/>
<path fill="#fff" d="M90 90h330v330H90z"/><path fill="#a9cfe0" d="M108 108h138v294H108zM264 108h138v294H264z"/><path fill="#8fb58a" d="M108 340q80-60 138-20v82H108zM264 330q70-40 138 10v62H264z"/>
<ellipse cx="610" cy="722" rx="430" ry="52" fill="#dcc9ad"/><path fill="#4f6f73" d="M330 440q0-46 46-46h388q46 0 46 46v150H330z"/><path fill="#5d8186" d="M280 500q0-34 36-34t36 34v66h436v-66q0-34 36-34t36 34v160H280z"/><path fill="#d98f5c" d="M392 470l92-14 14 92-92 14z"/><path fill="#3b2f27" d="M310 660h16v44h-16zM814 660h16v44h-16z"/>
<path fill="#3b2f27" d="M985 330h12v368h-12z"/><path fill="#3b2f27" d="M930 694h122v14H930z"/><path fill="#f0c667" d="M930 190h122l44 150H886z"/></svg>`,
)}`;

export default function MaskPainterWithAPrompt() {
  const painter = useRef<MaskPainterHandle>(null);
  const [empty, setEmpty] = useState(true);
  const [sent, setSent] = useState("");

  async function send(words: string) {
    const file = await painter.current?.toBlob({ marked: "transparent" });
    if (!file) return;
    const form = new FormData();
    form.set("prompt", words);
    form.set("mask", file.blob, "mask.png");
    // Yours: await fetch("/api/edit", { method: "POST", body: form });
    setSent(`Sent “${words}” with a mask of ${file.width} by ${file.height} pixels.`);
  }

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <MaskPainter
        src={room}
        alt="A living room with a sofa, a window and a lamp"
        actionsRef={painter}
        onMaskChange={(change) => setEmpty(change.empty)}
      />
      <PromptInput size="sm" onSubmit={({ text }) => send(text)}>
        <PromptInputTextarea
          aria-label="What should be there instead"
          placeholder="A tall plant in a clay pot"
        />
        <PromptInputToolbar>
          <p className="px-2 text-muted-foreground text-xs">
            {empty ? "Paint over what should change" : "Only the painted part changes"}
          </p>
          <PromptInputSubmit disabled={empty} />
        </PromptInputToolbar>
      </PromptInput>
      <p role="status" className="min-h-5 px-4 text-muted-foreground text-sm">
        {sent}
      </p>
    </div>
  );
}
