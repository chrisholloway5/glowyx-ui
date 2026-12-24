import { CopyButton } from "glowyx-ui";

const address = "The Glasshouse\n4 Harbour Lane\nLittle Example";

export default function CopyButtonWithLabel() {
  return (
    <div className="flex flex-wrap items-end gap-6">
      <address className="whitespace-pre-line text-sm not-italic leading-6">{address}</address>
      <CopyButton value={address} label="Copy address" showLabel variant="outline" size="sm" />
    </div>
  );
}
