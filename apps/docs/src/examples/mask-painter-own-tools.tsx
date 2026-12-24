"use client";

import {
  Button,
  MaskPainter,
  MaskPainterCanvas,
  Toggle,
  ToggleGroup,
  useMaskPainter,
} from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is a file or an address.
const room = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
<path fill="#e9e1d3" d="M0 0h1200v800H0z"/><path fill="#c9a983" d="M0 610h1200v190H0z"/><path fill="#b8946b" d="M0 610h1200v10H0z"/>
<path fill="#fff" d="M90 90h330v330H90z"/><path fill="#a9cfe0" d="M108 108h138v294H108zM264 108h138v294H264z"/><path fill="#8fb58a" d="M108 340q80-60 138-20v82H108zM264 330q70-40 138 10v62H264z"/>
<ellipse cx="610" cy="722" rx="430" ry="52" fill="#dcc9ad"/><path fill="#4f6f73" d="M330 440q0-46 46-46h388q46 0 46 46v150H330z"/><path fill="#5d8186" d="M280 500q0-34 36-34t36 34v66h436v-66q0-34 36-34t36 34v160H280z"/><path fill="#d98f5c" d="M392 470l92-14 14 92-92 14z"/><path fill="#3b2f27" d="M310 660h16v44h-16zM814 660h16v44h-16z"/>
<path fill="#3b2f27" d="M985 330h12v368h-12z"/><path fill="#3b2f27" d="M930 694h122v14H930z"/><path fill="#f0c667" d="M930 190h122l44 150H886z"/></svg>`,
)}`;

const brushes = [
  { label: "Fine", size: 16 },
  { label: "Medium", size: 60 },
  { label: "Broad", size: 140 },
];

function Tools() {
  const painter = useMaskPainter();
  const { tool, setTool, brushSize, setBrushSize, status, empty, canUndo, undo, clear } = painter;
  const isOff = status !== "loaded";
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <ToggleGroup
        aria-label="Brush"
        variant="outline"
        size="sm"
        disabled={isOff}
        value={tool === "brush" ? [String(brushSize)] : []}
        onValueChange={([size]) => {
          setTool("brush");
          if (size) setBrushSize(Number(size));
        }}
      >
        {brushes.map(({ label, size }) => (
          <Toggle key={label} value={String(size)}>
            {label}
          </Toggle>
        ))}
      </ToggleGroup>
      <Toggle
        variant="outline"
        size="sm"
        disabled={isOff}
        pressed={tool === "eraser"}
        onPressedChange={(pressed) => setTool(pressed ? "eraser" : "brush")}
      >
        Rub out
      </Toggle>
      <Button
        variant="ghost"
        size="sm"
        disabled={isOff || !canUndo}
        focusableWhenDisabled={!isOff}
        onClick={undo}
      >
        Undo
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={isOff || empty}
        focusableWhenDisabled={!isOff}
        onClick={clear}
      >
        Start again
      </Button>
    </div>
  );
}

export default function MaskPainterOwnTools() {
  return (
    <MaskPainter
      src={room}
      alt="A living room with a sofa, a window and a lamp"
      defaultBrushSize={60}
      className="max-w-xl"
    >
      <Tools />
      <MaskPainterCanvas />
    </MaskPainter>
  );
}
