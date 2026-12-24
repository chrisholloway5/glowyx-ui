// Codes in every shape, for qr-code.spec.ts to read from the screen as a camera would.
import { Button, downloadQrCode, encodeQr, QrCode, type QrCodeProps } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    /** How many squares of a picture are not as the text says, inside the part that a logo may take and outside it. */
    readCode: (
      picture: string,
      text: string,
      level: "M" | "H",
    ) => Promise<{ wrong: number; behind: number; edge: number }>;
  }
}

window.readCode = async (picture, text, level) => {
  const image = new Image();
  image.src = picture;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d") as CanvasRenderingContext2D;
  context.drawImage(image, 0, 0);
  const { size, get } = encodeQr(text, { level });
  const step = canvas.width / (size + 8);
  const isDark = (x: number, y: number) => {
    const at = (value: number) => Math.floor((value + 4.5) * step);
    const [r = 0, g = 0, b = 0] = context.getImageData(at(x), at(y), 1, 1).data;
    return 0.299 * r + 0.587 * g + 0.114 * b < 128;
  };
  // The outermost squares of the three marks, which round marks do without.
  const ends = [0, 6, size - 7, size - 1];
  const middle = (size - 1) / 2;
  const result = { wrong: 0, behind: 0, edge: 0 };
  for (let y = -4; y < size + 4; y += 1) {
    for (let x = -4; x < size + 4; x += 1) {
      const outside = Math.min(x, y) < 0 || Math.max(x, y) >= size;
      if (outside) {
        // The plate's round corners show the page.
        const inCorner = (x < 0 || x >= size) && (y < 0 || y >= size);
        if (!inCorner && isDark(x, y)) result.edge += 1;
      } else if (isDark(x, y) !== get(x, y) && !(ends.includes(x) && ends.includes(y))) {
        const far = Math.max(Math.abs(x - middle), Math.abs(y - middle));
        if (level === "H" && far <= size * 0.15) result.behind += 1;
        else result.wrong += 1;
      }
    }
  }
  return result;
};

const text = "https://example.com/menu";
const looks: Pick<QrCodeProps, "shape" | "eyes" | "tone">[] = [
  { shape: "square", eyes: "square" },
  { shape: "rounded", eyes: "rounded" },
  { shape: "dots", eyes: "rounded", tone: "primary" },
];
const mark = (
  <svg viewBox="0 0 10 10" aria-hidden="true">
    <circle cx="5" cy="5" r="5" fill="tomato" />
  </svg>
);

function Codes() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, padding: 16 }}>
      {looks.map((look) =>
        [undefined, mark].map((logo) => (
          <QrCode
            key={`${look.shape} ${logo ? "logo" : "plain"}`}
            data-testid={`${look.shape} ${logo ? "logo" : "plain"}`}
            value={text}
            label="Menu"
            logo={logo}
            logoSize={0.3}
            {...look}
          />
        )),
      )}
      <Button onClick={() => downloadQrCode(text, { shape: "dots" })}>Save the PNG</Button>
      <Button onClick={() => downloadQrCode(text, { type: "svg", shape: "rounded" })}>
        Save the SVG
      </Button>
    </div>
  );
}

function Login() {
  const [expired, setExpired] = useState(true);
  return (
    <QrCode
      value={text}
      label="Sign in"
      state={expired ? "expired" : "ready"}
      onRefresh={() => setExpired(false)}
    />
  );
}

/** Small, and with words that don't fit into a square. */
function Small() {
  return (
    <>
      <QrCode value={text} label="Small" size={96} state="expired" onRefresh={() => {}} />
      <QrCode
        value={text}
        label="Long words"
        size={96}
        state="expired"
        expiredLabel="Sicherheitsüberprüfungscode abgelaufen"
        refreshLabel="Zugangsberechtigung anfordern"
        onRefresh={() => {}}
      />
      <QrCode value={"a".repeat(3000)} label="Too long" size={96} />
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <Codes />
    <Login />
    <Small />
  </>,
);
