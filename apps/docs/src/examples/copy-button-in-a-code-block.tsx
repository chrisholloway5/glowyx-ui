import { CopyButton } from "glowyx-ui";

const code = `export default {
  title: "Garden diary",
  language: "en",
  plugins: ["search", "weather"],
};`;

export default function CopyButtonInACodeBlock() {
  return (
    <figure className="relative w-full max-w-md rounded-xl border border-border bg-card">
      <figcaption className="border-border border-b px-4 py-2.5 font-medium text-sm">
        site.config.ts
      </figcaption>
      <CopyButton
        value={code}
        label="Copy the code"
        size="sm"
        tooltipSide="left"
        className="absolute end-2 top-1.5"
      />
      <pre dir="ltr" className="wrap-anywhere whitespace-pre-wrap p-4 font-mono text-sm leading-6">
        <code>{code}</code>
      </pre>
    </figure>
  );
}
