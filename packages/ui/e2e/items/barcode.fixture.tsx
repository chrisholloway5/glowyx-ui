// Barcodes in every format and look, for barcode.spec.ts to read from the screen as a scanner would.
import { Barcode, type BarcodeProps } from "glowyx-ui";

type Code = Pick<BarcodeProps, "value" | "format">;

export const codes = {
  "code-128": { value: "PKG-00421987", format: "code-128" },
  "ean-13": { value: "4006381333931", format: "ean-13" },
  "ean-8": { value: "73513537", format: "ean-8" },
  "upc-a": { value: "036000291452", format: "upc-a" },
  "code-39": { value: "SHELF A-12", format: "code-39" },
  "itf-14": { value: "15400141288763", format: "itf-14" },
} satisfies Record<string, Code>;

const all = Object.entries(codes);
const row = { display: "flex", flexWrap: "wrap", gap: 16, padding: 16 } as const;

export function Upright() {
  return (
    <div style={row}>
      {all.map(([name, code]) => (
        <Barcode key={name} data-code={name} label={name} {...code} />
      ))}
    </div>
  );
}

export function Above() {
  return (
    <div style={row}>
      {all.map(([name, code]) => (
        <Barcode key={name} data-code={name} label={name} {...code} valuePosition="above" />
      ))}
    </div>
  );
}

export function Turned() {
  return (
    <div style={row}>
      {all.map(([name, code]) => (
        <Barcode key={name} data-code={name} label={name} {...code} rotate={90} />
      ))}
    </div>
  );
}

/** Each starts in the middle of a pixel. */
export function BetweenPixels() {
  return (
    <div style={{ ...row, padding: 16.5 }}>
      {all.map(([name, code]) => (
        <Barcode key={name} data-code={name} label={name} {...code} moduleWidth={1} />
      ))}
    </div>
  );
}

/** The theme's colour is as light as it can be, and the page has a rule of its own for pictures. */
export function Primary() {
  return (
    <div style={{ ...row, "--primary": "oklch(0.9 0.19 100)" } as typeof row}>
      <style>{"svg { max-width: 100%; width: auto; height: auto }"}</style>
      {all.map(([name, code]) => (
        <Barcode key={name} data-code={name} label={name} {...code} tone="primary" />
      ))}
    </div>
  );
}

const products = all.filter(([name]) => /ean|upc/.test(name));

/** In two fonts, whose digits aren't equally wide. */
export function Digits() {
  return (
    <>
      {["'Courier New', 'Liberation Mono'", "Arial, 'Liberation Sans'"].map((font) => (
        <div key={font} style={{ ...row, "--font-mono": font } as typeof row}>
          {products.flatMap(([name, code]) => [
            <Barcode key={name} data-code={name} label={name} {...code} />,
            <Barcode
              key={`${name} up`}
              data-code={name}
              label={name}
              {...code}
              quietZone={false}
            />,
            <Barcode key={`${name} turned`} data-code={name} label={name} {...code} rotate={90} />,
          ])}
        </div>
      ))}
    </>
  );
}

/** Keeps what a page says in the console, so that a test can ask for it. */
export function KeepWarnings() {
  return (
    <script
      // biome-ignore lint/security/noDangerouslySetInnerHtml: the fixture's own script.
      dangerouslySetInnerHTML={{
        __html: "window.said=[];console.warn=(...all)=>{window.said.push(all.join(' '))}",
      }}
    />
  );
}

/** A long code in boxes that are too narrow for it, each of which would grow with its content. */
export function Narrow() {
  return (
    <div style={{ width: 280 }}>
      <div style={{ display: "grid" }}>
        <Barcode data-code="grid" value="00340434161094042557" label="Parcel" />
      </div>
      <div style={{ display: "flex" }}>
        <div>
          <Barcode data-code="flex" value="00340434161094042557" label="Parcel" />
        </div>
      </div>
      <Barcode data-code="turned" value="00340434161094042557" label="Parcel" rotate={90} />
    </div>
  );
}

/** Values whose words are wider than their bars once the text is twice as large. */
export function LargeText() {
  return (
    <div style={row}>
      <Barcode value="00340434161094042557" label="Parcel" moduleWidth={1} />
      <Barcode value="00340434161094042557" label="Parcel" moduleWidth={1} valuePosition="above" />
      <Barcode value="15400141288763" format="itf-14" label="Carton" moduleWidth={1} />
      <Barcode value="4006381333931" format="ean-13" label="Product" moduleWidth={1} />
      <Barcode value="00340434161094042557" label="Parcel" moduleWidth={1} rotate={90} />
    </div>
  );
}

/** On a label that is white itself, but not in forced colours. */
export function OnALabel() {
  return (
    <div style={{ width: 300, padding: 20, background: "white" }}>
      <Barcode data-code="ean-13" {...codes["ean-13"]} label="Product" surface="none" />
    </div>
  );
}

/** In a row whose other half is higher. */
export function InARow() {
  return (
    <div style={{ display: "flex", gap: 16, width: 500 }}>
      <Barcode data-code="ean-13" {...codes["ean-13"]} label="Product" />
      <p>{"Some words that take the room that is left. ".repeat(8)}</p>
    </div>
  );
}
