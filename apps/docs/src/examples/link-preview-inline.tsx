import { LinkPreview } from "glowyx-ui";
import { FileTextIcon, PackageIcon } from "lucide-react";

export default function LinkPreviewInline() {
  return (
    <p className="max-w-md text-sm leading-relaxed">
      The lamp in{" "}
      <LinkPreview layout="inline" href="#order-1042" title="Order 1042" icon={<PackageIcon />} />{" "}
      came with the wrong plug. What we send instead is in{" "}
      <LinkPreview
        layout="inline"
        href="#returns"
        title="Returns and swaps"
        icon={<FileTextIcon />}
      />
      , and the maker says which plug it needs on{" "}
      <LinkPreview layout="inline" href="https://lamps.example/plugs" title="Plugs by country" />.
    </p>
  );
}
