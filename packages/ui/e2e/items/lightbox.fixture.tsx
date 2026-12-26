import { Lightbox, LightboxContent, type LightboxItem, LightboxTrigger } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const draw = (name: string, color: string, width: number, height: number): LightboxItem => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path fill="${color}" d="M0 0h${width}v${height}H0z"/><circle cx="${width / 2}" cy="${height / 2}" r="40" fill="#fff"/></svg>`,
  )}`,
  alt: name,
  width,
  height,
});

const items = [
  draw("Red", "#a33", 2400, 1200),
  draw("Green", "#373", 2400, 1200),
  { ...draw("Small", "#337", 240, 160), caption: "A small one" },
];

function Order() {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus(), []);
  return <input ref={field} aria-label="How many" />;
}

/** It closes for something else in the page. */
export function LeadsOn() {
  const [open, setOpen] = useState(false);
  const [orders, setOrders] = useState(false);
  return (
    <>
      <Lightbox items={items} open={open} onOpenChange={setOpen}>
        <LightboxTrigger index={0}>Red</LightboxTrigger>
        <LightboxContent>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setOrders(true);
            }}
          >
            Order a print
          </button>
        </LightboxContent>
      </Lightbox>
      {orders && <Order />}
    </>
  );
}

export function Gallery() {
  const [open, setOpen] = useState(false);
  return (
    <Lightbox items={items} open={open} onOpenChange={setOpen}>
      <button type="button" onClick={() => setOpen(true)}>
        Open again
      </button>
      <div style={{ display: "flex", gap: 8, padding: 24 }}>
        {items.map(({ src, alt }, index) => (
          <LightboxTrigger key={alt} index={index}>
            <img src={src} alt={alt} width={80} height={80} style={{ objectFit: "cover" }} />
          </LightboxTrigger>
        ))}
      </div>
      <LightboxContent actions={["zoom", "rotate"]} />
    </Lightbox>
  );
}
