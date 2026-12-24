import { CommandSnippet } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type commandSnippet from "../content/items/command-snippet.ts";

export default function CommandSnippetVariant({
  surface,
  size,
  tabs,
  prompt,
}: CombinationOf<typeof commandSnippet>) {
  return (
    <div className="w-72 max-w-full">
      <CommandSnippet
        {...(tabs === "managers"
          ? { packages: "glowyx-ui" }
          : { command: "npm install glowyx-ui" })}
        surface={surface}
        size={size}
        prompt={prompt === "on" ? "$" : false}
        syncKey={false}
      />
    </div>
  );
}
