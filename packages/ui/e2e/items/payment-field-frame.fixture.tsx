import {
  Input,
  PaymentFieldFrame,
  type PaymentFieldFrameProps,
  PaymentFieldRow,
  useTokenStyles,
} from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

const provider = `<!doctype html><html lang="en"><title>Card</title><style>body{margin:0}input{width:100%;box-sizing:border-box;height:20px;border:0;outline:0;background:none}</style><input aria-label="Card number">`;

function Framed(props: Partial<PaymentFieldFrameProps>) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [focused, setFocused] = useState(false);
  const input = () => frame.current?.contentDocument?.querySelector("input");
  return (
    <PaymentFieldFrame
      label="Framed"
      focused={focused}
      onLabelPress={() => input()?.focus()}
      {...props}
    >
      <iframe
        ref={frame}
        title="Card number"
        srcDoc={provider}
        style={{ display: "block", width: "100%", height: 20, border: 0 }}
        onLoad={() => {
          input()?.addEventListener("focus", () => setFocused(true));
          input()?.addEventListener("blur", () => setFocused(false));
        }}
      />
    </PaymentFieldFrame>
  );
}

function Heights() {
  const [loading, setLoading] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setLoading(false)}>
        Ready
      </button>
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size} style={{ display: "flex", gap: 8 }}>
          <Input aria-label={`Input ${size}`} size={size} />
          <PaymentFieldFrame
            label={`Frame ${size}`}
            size={size}
            loading={loading}
            data-testid={`frame-${size}`}
          >
            <div style={{ height: 20 }} />
          </PaymentFieldFrame>
        </div>
      ))}
    </>
  );
}

function Styles() {
  const part = useRef<HTMLDivElement>(null);
  const page = useTokenStyles();
  const inPart = useTokenStyles(part);
  return (
    <div ref={part} data-testid="part">
      <output data-testid="page-styles">{JSON.stringify(page)}</output>
      <output data-testid="part-styles">{JSON.stringify(inPart)}</output>
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 20 }}>
    <Framed />
    <Heights />
    <div data-testid="row" style={{ width: 600 }}>
      <PaymentFieldRow label="Card details">
        <PaymentFieldFrame label="Number" focused>
          1234
        </PaymentFieldFrame>
        <PaymentFieldFrame label="Date">12 / 30</PaymentFieldFrame>
        <PaymentFieldFrame label="Code">123</PaymentFieldFrame>
      </PaymentFieldRow>
    </div>
    <Styles />
  </main>,
);
