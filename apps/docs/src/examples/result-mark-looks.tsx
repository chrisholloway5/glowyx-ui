import { ResultMark } from "glowyx-ui";

export default function ResultMarkLooks() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-10">
      <ResultMark variant="ring" size="lg" label="Ring" />
      <ResultMark variant="solid" size="lg" label="Solid" />
      <ResultMark variant="seal" size="lg" label="Seal" />
    </div>
  );
}
