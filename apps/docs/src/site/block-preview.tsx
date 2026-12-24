import type { ReactNode } from "react";
import { BlockFrame } from "./block-frame";
import { Tabs } from "./tabs";

/** A block running live, with a Code tab that shows its files exactly as they are. */
export function BlockPreview({
  id,
  label,
  code,
}: {
  id: string;
  label: string;
  /** The block's files. */
  code: ReactNode;
}) {
  return (
    <Tabs
      label={label}
      items={[
        {
          title: "Preview",
          content: <BlockFrame fullPage={`/blocks/${id}/`} label={label} />,
        },
        { title: "Code", content: code },
      ]}
    />
  );
}
