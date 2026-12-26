import {
  Field,
  FieldLabel,
  GeneratedLabel,
  GeneratedLabelContent,
  type GeneratedLabelProps,
  GeneratedSurface,
  Input,
} from "glowyx-ui";
import { useState } from "react";

const font = { fontFamily: "Arial, sans-serif", padding: 24 };
const variants = ["text", "icon", "sentence"] as const;
const sizes = ["xs", "sm", "md"] as const;

const Details = (props: GeneratedLabelProps) => (
  <GeneratedLabel {...props}>
    <GeneratedLabelContent>
      <p>From 214 reviews.</p>
    </GeneratedLabelContent>
  </GeneratedLabel>
);

export const Buttons = () => (
  <div style={{ ...font, display: "grid", gap: 40, justifyItems: "start" }}>
    {variants.flatMap((variant) =>
      sizes.map((size) => <Details key={`${variant} ${size}`} variant={variant} size={size} />),
    )}
  </div>
);

/** As high with the way back as without it, or the field below would jump at the first letter. */
export function InAField() {
  const [title, setTitle] = useState("Water damage");
  const state = title === "Water damage" ? "generated" : "edited";
  return (
    <Field style={{ ...font, width: 320 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <FieldLabel>Title</FieldLabel>
        <Details size="sm" state={state} onRevert={() => setTitle("Water damage")} />
      </div>
      <GeneratedSurface
        state={state}
        render={<Input value={title} onChange={(event) => setTitle(event.target.value)} />}
      />
    </Field>
  );
}

export const OnPaper = () => (
  <div style={font}>
    <p id="text">Most of them praise the breakfast.</p>
    {variants.map((variant) => (
      <p key={variant} data-testid={variant}>
        <Details variant={variant} state="edited" onRevert={() => {}} />
      </p>
    ))}
  </div>
);

export const Narrow = () => (
  <div style={{ ...font, padding: 0, width: 220 }}>
    <Details
      variant="sentence"
      state="reviewed"
      reviewedBy="Dr Wolfeschlegelsteinhausenbergerdorff-Montgomery"
      reviewedAt="2026-12-12T09:30:00Z"
    />
    <GeneratedLabel variant="sentence" state="edited" onRevert={() => {}} />
    <GeneratedLabel
      label="Mit künstlicher Intelligenz geschrieben"
      state="edited"
      onRevert={() => {}}
    />
  </div>
);

export const Wireframe = () => (
  <div style={font}>
    <GeneratedSurface data-testid="lit" style={{ height: 80 }} />
    <div className="wireframe">
      <GeneratedSurface data-testid="plain" style={{ height: 80 }} />
    </div>
  </div>
);
