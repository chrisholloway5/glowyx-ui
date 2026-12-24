import { ThumbToggleIcon, Toggle, ToggleGroup } from "glowyx-ui";
import { useId } from "react";

export default function FavoriteIconsVotes() {
  const question = useId();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p id={question}>Did this page help you?</p>
      {/* A group of toggles holds one at a time, and a second press takes the vote back. */}
      <ToggleGroup aria-labelledby={question} variant="outline" size="icon">
        <Toggle value="yes" aria-label="Yes">
          <ThumbToggleIcon size="md" fill="soft" />
        </Toggle>
        <Toggle value="no" aria-label="No">
          <ThumbToggleIcon size="md" fill="soft" direction="down" />
        </Toggle>
      </ToggleGroup>
    </div>
  );
}
