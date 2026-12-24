import { ResultMark } from "glowyx-ui";

const results = [
  { result: "success", text: "Backup finished" },
  { result: "error", text: "Upload failed" },
  { result: "warning", text: "Two files were skipped" },
  { result: "info", text: "Waiting for approval" },
] as const;

export default function ResultMarkBasic() {
  return (
    <ul className="grid w-full max-w-2xl gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
      {results.map(({ result, text }) => (
        <li key={result} className="flex flex-col items-center gap-5 text-center text-sm">
          <ResultMark result={result} />
          {text}
        </li>
      ))}
    </ul>
  );
}
