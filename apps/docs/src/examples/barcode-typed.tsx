"use client";

import { Barcode, Field, FieldDescription, FieldLabel, Input } from "glowyx-ui";
import { useState } from "react";

export default function BarcodeTyped() {
  const [number, setNumber] = useState("978-3-16-148410-0");
  return (
    <div className="grid w-full max-w-xs gap-4">
      <Field>
        <FieldLabel>ISBN</FieldLabel>
        <Input inputMode="numeric" value={number} onValueChange={setNumber} />
        <FieldDescription>The thirteen digits on the back of a book.</FieldDescription>
      </Field>
      <div className="min-h-24">
        <Barcode value={number} format="ean-13" label="ISBN" />
      </div>
    </div>
  );
}
