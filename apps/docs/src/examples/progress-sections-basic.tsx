import { ProgressSection, ProgressSections } from "glowyx-ui";

export default function ProgressSectionsBasic() {
  return (
    <ProgressSections
      label="Storage"
      max={128}
      legend="below"
      format={{ style: "unit", unit: "gigabyte" }}
      className="max-w-md"
    >
      <ProgressSection value={46} label="Photos" />
      <ProgressSection value={21} label="Apps" />
      <ProgressSection value={9} label="Mail" />
      <ProgressSection value={52} label="Free" tone="empty" />
    </ProgressSections>
  );
}
