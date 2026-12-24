import { TransferProgressIcon } from "glowyx-ui";

const states = [
  { state: "idle", word: "Download" },
  { state: "waiting", word: "Waiting for its turn" },
  { state: "running", word: "Downloading, 65%", value: 0.65 },
  { state: "running", word: "Downloading, size unknown" },
  { state: "paused", word: "Paused at 65%", value: 0.65 },
  { state: "done", word: "Downloaded" },
  { state: "failed", word: "Failed" },
] as const;

export default function TransferProgressIconBasic() {
  return (
    <ul className="grid gap-3 text-sm">
      {states.map(({ word, ...props }) => (
        <li key={word} className="flex items-center gap-3">
          <TransferProgressIcon size="lg" {...props} />
          {word}
        </li>
      ))}
    </ul>
  );
}
