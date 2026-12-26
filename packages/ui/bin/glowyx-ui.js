#!/usr/bin/env node
/** The package's command: `npx glowyx-ui sources app/glowyx-ui.css`. */
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { writeSources } from "./sources.js";

const HELP = `glowyx-ui sources <file.css> [--all] [--from <folder>]

Writes a small stylesheet with the files of glowyx-ui that your app uses, so that Tailwind CSS takes the
classes of those components and no others. Import it below the theme:

  @import "tailwindcss";
  @import "glowyx-ui/theme-only.css";
  @import "./glowyx-ui.css";

  <file.css>       Next to your main stylesheet: src/app/glowyx-ui.css if your app is in src.
  --all            Every component. For development: one that you add then has its classes at once.
  --from <folder>  Where your code is, if not all of it is below this folder. Once for each folder.`;

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      all: { type: "boolean" },
      from: { type: "string", multiple: true },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });
  const [command, out, ...rest] = positionals;
  if (values.version) {
    const manifest = readFileSync(new URL("../package.json", import.meta.url), "utf8");
    console.log(JSON.parse(manifest).version);
  } else if (values.help || !command) console.log(HELP);
  else if (command !== "sources") throw new Error(`There is no command ${command}`);
  else if (!out || rest.length > 0) throw new Error("Name one stylesheet to write");
  else console.log(writeSources({ app: process.cwd(), out, from: values.from, all: values.all }));
} catch (error) {
  console.error(`glowyx-ui: ${error instanceof Error ? error.message : error}`);
  console.error("See glowyx-ui --help");
  process.exitCode = 1;
}
