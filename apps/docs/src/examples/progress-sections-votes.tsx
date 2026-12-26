import { ProgressSection, ProgressSections } from "glowyx-ui";

export default function ProgressSectionsVotes() {
  return (
    <div className="w-full max-w-md space-y-3">
      <p className="font-medium text-sm">Shall we close the office on 27 December?</p>
      <ProgressSections label="Votes" max={40} size="lg" legend="end">
        <ProgressSection value={24} label="Yes" tone="success" />
        <ProgressSection value={10} label="No" tone="error" />
        <ProgressSection value={6} label="No answer yet" tone="empty" />
      </ProgressSections>
    </div>
  );
}
