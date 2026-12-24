import { FileTypeIcon } from "glowyx-ui";

export default function Attachment() {
  return (
    <p className="flex items-center gap-3 font-medium text-sm">
      <FileTypeIcon name="Q3 report.pdf" size="lg" />
      Q3 report.pdf
    </p>
  );
}
