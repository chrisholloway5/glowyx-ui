import { EmailColumn, EmailColumns, EmailFrame, EmailText } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type emailColumns from "../content/items/email-columns.ts";

export default function EmailColumnsVariant({ widths, align }: CombinationOf<typeof emailColumns>) {
  const words = ["One", "Two is longer than the others are", "Three"];
  return (
    <EmailFrame title="Columns" variant="plain" width={420} className="w-105 max-w-full">
      <EmailColumns widths={widths} align={align} width={420}>
        {words.slice(0, widths === "thirds" ? 3 : 2).map((word) => (
          <EmailColumn key={word} tone="muted">
            <EmailText size="sm">{word}</EmailText>
          </EmailColumn>
        ))}
      </EmailColumns>
    </EmailFrame>
  );
}
