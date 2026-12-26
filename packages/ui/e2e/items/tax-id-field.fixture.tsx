import { TaxIdField, type TaxIdFieldProps, type TaxIdResult } from "glowyx-ui";
import { useState } from "react";

function Company({ narrow, ...props }: Partial<TaxIdFieldProps> & { narrow?: boolean }) {
  const [sent, setSent] = useState("");
  return (
    <form
      style={{ width: narrow ? 150 : 260, margin: 40 }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get("vat")));
      }}
    >
      <TaxIdField aria-label="VAT number" name="vat" country="AT" locale="en" {...props} />
      <button type="submit" style={{ display: "block", height: 20 }}>
        Send
      </button>
      <output>{sent}</output>
    </form>
  );
}

export const Plain = () => <Company />;

export const Narrow = () => <Company narrow />;

const check = (id: string): Promise<TaxIdResult> =>
  Promise.resolve({ status: id.endsWith("8") ? "valid" : "invalid", name: "شركة النور" });

export const Checked = () => <Company onCheck={check} />;
