"use client";

import { MaskPainter } from "glowyx-ui";
import { useState } from "react";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is a file or an address.
const room = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
<path fill="#e9e1d3" d="M0 0h1200v800H0z"/><path fill="#c9a983" d="M0 610h1200v190H0z"/><path fill="#b8946b" d="M0 610h1200v10H0z"/>
<path fill="#fff" d="M90 90h330v330H90z"/><path fill="#a9cfe0" d="M108 108h138v294H108zM264 108h138v294H264z"/><path fill="#8fb58a" d="M108 340q80-60 138-20v82H108zM264 330q70-40 138 10v62H264z"/>
<ellipse cx="610" cy="722" rx="430" ry="52" fill="#dcc9ad"/><path fill="#4f6f73" d="M330 440q0-46 46-46h388q46 0 46 46v150H330z"/><path fill="#5d8186" d="M280 500q0-34 36-34t36 34v66h436v-66q0-34 36-34t36 34v160H280z"/><path fill="#d98f5c" d="M392 470l92-14 14 92-92 14z"/><path fill="#3b2f27" d="M310 660h16v44h-16zM814 660h16v44h-16z"/>
<path fill="#3b2f27" d="M985 330h12v368h-12z"/><path fill="#3b2f27" d="M930 694h122v14H930z"/><path fill="#f0c667" d="M930 190h122l44 150H886z"/></svg>`,
)}`;

// What a model that finds things in pictures sends back: white where it thinks the lamp is.
const proposal = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><path d="M0 0h600v400H0z"/><path fill="#fff" d="M460 88h70l26 88h-52v172h30v12h-78v-12h30V176h-52z"/></svg>`,
)}`;

export default function MaskPainterStartFromAMask() {
  const [share, setShare] = useState(0);
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <p className="text-center text-sm">
        We found the lamp. Paint what is missing, and rub out what is too much.
      </p>
      <MaskPainter
        src={room}
        alt="A living room with a sofa, a window and a lamp"
        mask={proposal}
        onMaskChange={({ coverage }) => setShare(coverage)}
      />
      <p className="text-center text-muted-foreground text-sm tabular-nums">
        {(share * 100).toFixed(1)}% of the picture
      </p>
    </div>
  );
}
