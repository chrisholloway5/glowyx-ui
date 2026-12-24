import { Result, ResultDescription, ResultIcon, ResultTitle } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/result.ts";

const words = {
  success: ["Payment received", "The receipt is in your inbox."],
  info: ["Your trial ends on Friday", "Choose a plan to go on after that."],
  warning: ["Two rows were left out", "They have no date. All others are in."],
  error: ["The import failed", "The file is damaged. Nothing was changed."],
  pending: ["Your transfer is on its way", "Banks take up to three days."],
  "not-found": ["We can't find this page", "It may have moved."],
  forbidden: ["You need access", "Ask the owner to let you in."],
  "server-error": ["Something broke on our side", "Try again in a few minutes."],
  maintenance: ["Back at 6 in the morning", "We are moving to new servers."],
} as const;

export default function ResultVariant({ status, size }: CombinationOf<typeof item>) {
  const [title, description] = words[status];
  return (
    <Result status={status} size={size} className="w-72 max-w-full">
      <ResultIcon />
      {/* biome-ignore lint/a11y/useHeadingContent: its content is the title's */}
      <ResultTitle render={<h3 />}>{title}</ResultTitle>
      <ResultDescription>{description}</ResultDescription>
    </Result>
  );
}
