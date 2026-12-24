"use client";

import { Field, FieldLabel, type Signature, SignaturePad } from "glowyx-ui";
import { useState } from "react";

export default function SignaturePadTypeExample() {
  const [signature, setSignature] = useState<Signature | null>(null);
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Sign with your name</FieldLabel>
      <SignaturePad
        modes={["type", "draw"]}
        value={signature}
        onValueChange={setSignature}
        typedFonts={[
          '"Segoe Script", "Snell Roundhand", cursive',
          '"Lucida Handwriting", "Bradley Hand", cursive',
          "Georgia, serif",
        ]}
      />
      <p role="status" className="text-muted-foreground text-sm">
        {signature ? "Signed. You can still change it." : "Not signed yet."}
      </p>
    </Field>
  );
}
