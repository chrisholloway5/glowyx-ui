import { PullQuote } from "glowyx-ui";

export default function PullQuoteLooks() {
  return (
    <div className="w-full max-w-prose">
      <PullQuote>Plain: the size alone sets it apart.</PullQuote>
      <PullQuote variant="lines">Lines: a pause above and below.</PullQuote>
      <PullQuote variant="bar">Bar: held at its start, like a note in the margin.</PullQuote>
      <PullQuote variant="mark">Mark: for words that somebody said.</PullQuote>
    </div>
  );
}
