/**
 * Reads the types of the packed package with the oldest TypeScript that Getting started names, in an app
 * that has them all checked (no `skipLibCheck`): `npm run build && node scripts/package/check-typescript.ts`.
 */
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { OLDEST_TYPESCRIPT } from "../../apps/docs/src/content/typescript.ts";
import { packPackage, type } from "../docs/local-package.ts";

const APP = `import * as ui from "glowyx-ui";
import type { PagerProps } from "glowyx-ui";
import { Button } from "glowyx-ui/button";

const pager: PagerProps = { total: 40, onPageChange: (page) => page.toFixed() };

export const page = (
  <ui.DateSettingsProvider locale="de-DE" labels={{ week: (week) => \`Woche \${week}\` }}>
    <Button variant="outline" onClick={(event) => event.currentTarget.blur()}>
      Go
    </Button>
    <ui.Pager {...pager} />
  </ui.DateSettingsProvider>
);

// @ts-expect-error There is no such size. Without this the types might be read as \`any\`.
export const wrong = <Button size="huge" />;
`;

const CONFIG = {
  compilerOptions: {
    target: "ES2022",
    lib: ["ES2022", "DOM", "DOM.Iterable"],
    module: "ESNext",
    moduleResolution: "bundler",
    jsx: "react-jsx",
    strict: true,
    noEmit: true,
    types: [],
  },
  files: ["app.tsx"],
};

if (!existsSync(join(import.meta.dirname, "..", "..", "packages", "ui", "dist", "index.d.ts")))
  throw new Error("Build the package first: npm run build");
const work = mkdtempSync(join(tmpdir(), "glowyx-types-"));
try {
  writeFileSync(join(work, "package.json"), '{ "private": true, "type": "module" }');
  writeFileSync(join(work, "tsconfig.json"), JSON.stringify(CONFIG));
  writeFileSync(join(work, "app.tsx"), APP);
  const tarball = await packPackage(work);
  const react = "react@19 react-dom@19 @types/react@19 @types/react-dom@19";
  await type(
    `npm install --no-audit --no-fund "${tarball}" ${react} typescript@${OLDEST_TYPESCRIPT}`,
    work,
  );
  await type("npx tsc --version", work);
  await type("npx tsc", work);
  console.log(`TypeScript ${OLDEST_TYPESCRIPT} reads all types of the package`);
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5 });
}
