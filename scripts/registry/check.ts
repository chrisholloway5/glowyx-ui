/**
 * Installs every registry item into a fresh Vite app through the shadcn CLI, then lints, type-checks
 * and builds that app. Beside it, adds some of the items to an app that already has shadcn's own
 * components, which must keep them. Run: `node scripts/registry/check.ts [--keep]`.
 */
import { spawn, spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { serverSafe } from "../package/server-safe.ts";
import { installedProblems } from "./installed.ts";
import { startsWithUseClient } from "./lib.ts";
import { serveDir } from "./serve.ts";

const PORT = 4319;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const here = import.meta.dirname;
const keep = process.argv.includes("--keep");
const isWindows = process.platform === "win32";

/**
 * Runs a command and waits for it. Async on purpose: the registry server lives in this
 * process, and a blocking spawnSync would stop it answering the shadcn CLI.
 */
function run(command: string, args: string[], cwd: string): Promise<void> {
  console.log(`\n$ ${command} ${args.join(" ")}`);
  return new Promise((resolveRun, reject) => {
    // No stdin, so nothing can wait on a prompt. npm and npx are .cmd shims on
    // Windows, which only start through a shell.
    const child = spawn(command, args, {
      cwd,
      stdio: ["ignore", "inherit", "inherit"],
      shell: isWindows,
    });
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) resolveRun();
      else reject(new Error(`${command} ${args[0] ?? ""} exited with ${code}`));
    });
  });
}

/**
 * Like `run`, for a command that runs beside others: what it says is printed in one piece at the
 * end, and returned.
 */
function runBeside(
  command: string,
  args: string[],
  cwd: string,
  env: Record<string, string> = {},
): Promise<string> {
  return new Promise((resolveRun, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: { ...process.env, ...env },
      stdio: ["ignore", "pipe", "pipe"],
      // Node itself starts without a shell, which would split a path with a space in it.
      shell: isWindows && command !== process.execPath,
    });
    let output = "";
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding("utf8").on("data", (text: string) => {
        output += text;
      });
    }
    child.once("error", reject);
    child.once("close", (code) => {
      const line = `${basename(command)} ${args.join(" ")}`;
      console.log(`\n[beside] $ ${line}\n${output}`);
      if (code === 0) resolveRun(output);
      else reject(new Error(`${line} exited with ${code}`));
    });
  });
}

function expectFile(app: string, path: string, check?: (text: string) => string | undefined): void {
  const file = join(app, path);
  if (!existsSync(file)) throw new Error(`${path} was not installed`);
  const problem = check?.(readFileSync(file, "utf8"));
  if (problem) throw new Error(`${path}: ${problem}`);
}

/** The built stylesheet must hold the class, so a token that never reached the app fails here. */
function expectBuiltCss(app: string, selector: string): void {
  const dir = join(app, "dist", "assets");
  const css = readdirSync(dir)
    .filter((name) => name.endsWith(".css"))
    .map((name) => readFileSync(join(dir, name), "utf8"))
    .join("\n");
  if (!css.includes(selector)) throw new Error(`the built CSS lacks ${selector}`);
}

/** The React rules of shadcn's own templates, over every installed file. A warning fails too. */
async function lintInstalled(app: string): Promise<void> {
  const eslint = join(here, "../../node_modules/eslint/bin/eslint.js");
  const config = join(here, "eslint.config.mjs");
  const options = ["--max-warnings", "0", "--ignore-pattern", "src/main.tsx"];
  await runBeside(process.execPath, [eslint, "-c", config, ...options, "src"], app);
}

/** What is added to the app that has shadcn's button, dialog, label and toggle. */
const ADDED_BESIDE_SHADCN = [
  "alert-dialog",
  "drawer",
  "toast",
  "pagination",
  "field",
  "select",
  "slider",
  "toggle-group",
];

/**
 * The files the CLI writes for these items and everything they need. Each is mapped to the item it is
 * from and, if that item wasn't asked for, the one that needs it.
 */
function filesOf(names: string[]): Map<string, string> {
  const folders: Record<string, string> = { ui: "components/ui", hooks: "hooks", lib: "lib" };
  const files = new Map<string, string>();
  const seen = new Set<string>();
  const queue = names.map((name) => ({ name, from: `the item "${name}"` }));
  for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
    const { name, from } = next;
    if (seen.has(name)) continue;
    seen.add(name);
    const item = JSON.parse(readFileSync(join(registryOut, "r", `${name}.json`), "utf8")) as {
      files: { path: string }[];
      registryDependencies: string[];
    };
    for (const { path } of item.files) {
      const folder = folders[basename(dirname(path))];
      if (!folder) throw new Error(`${name}: no folder for ${path}`);
      files.set(`src/${folder}/${basename(path)}`, from);
    }
    for (const url of item.registryDependencies) {
      const needed = basename(url, ".json");
      queue.push({ name: needed, from: `the item "${needed}", which "${name}" needs` });
    }
  }
  return files;
}

/**
 * Most people who copy a component have shadcn's already. Adding ours must ask them nothing, leave
 * their files alone and compile beside them. `fresh` is the other app, which has every item: its
 * packages serve this one too.
 */
async function addBesideShadcn(app: string, fresh: string): Promise<void> {
  cpSync(join(here, "fixture"), app, { recursive: true });
  rmSync(join(app, "src/main.tsx"));
  cpSync(join(here, "fixture-shadcn"), app, { recursive: true });
  cpSync(join(fresh, "package.json"), join(app, "package.json"));
  symlinkSync(join(fresh, "node_modules"), join(app, "node_modules"), "junction");

  const sources = readdirSync(join(app, "src"), { recursive: true, encoding: "utf8" })
    .filter((path) => /\.tsx?$/.test(path))
    .map((path) => `src/${path.replaceAll("\\", "/")}`);
  const before = new Map(sources.map((path) => [path, readFileSync(join(app, path), "utf8")]));
  const added = filesOf(ADDED_BESIDE_SHADCN);
  for (const [path, from] of added) {
    if (before.has(path))
      throw new Error(`the CLI would ask to overwrite ${path}. It is from ${from}`);
  }

  // No --yes and no --overwrite. At a question the CLI finds no stdin, and stops there with exit 0.
  // Its npm install is a dry run: the packages are there, and belong to the other app.
  const urls = ADDED_BESIDE_SHADCN.map((name) => `${BASE_URL}/r/${name}.json`);
  const output = await runBeside("npx", ["shadcn", "add", ...urls], app, {
    npm_config_dry_run: "true",
  });
  if (/would you like/i.test(output)) throw new Error("shadcn add asked a question");
  for (const path of added.keys()) {
    if (!existsSync(join(app, path))) throw new Error(`${path} was not added`);
  }
  for (const [path, text] of before) {
    if (readFileSync(join(app, path), "utf8") !== text) throw new Error(`${path} was changed`);
  }
  await runBeside("npx", ["tsc", "--noEmit"], app);

  // Someone else takes our Button instead of shadcn's. The calls in button-calls.tsx still compile.
  cpSync(join(fresh, "src/ui/button.tsx"), join(app, "src/components/ui/button.tsx"));
  await runBeside("npx", ["tsc", "--noEmit"], app);
}

const registryOut = mkdtempSync(join(tmpdir(), "glowyx-registry-"));
const app = mkdtempSync(join(tmpdir(), "glowyx-app-"));
const shadcnApp = mkdtempSync(join(tmpdir(), "glowyx-shadcn-app-"));
let server: { close(): Promise<void> } | undefined;
let beside: Promise<PromiseSettledResult<void>[]> | undefined;

try {
  // 1. Build the registry with URLs that point at the local server.
  const build = spawnSync(
    process.execPath,
    [join(here, "build.ts"), "--base-url", BASE_URL, "--out", registryOut],
    { stdio: "inherit" },
  );
  if (build.status !== 0) throw new Error("registry build failed");
  const manifest = JSON.parse(readFileSync(join(registryOut, "r", "registry.json"), "utf8")) as {
    items: { name: string; type: string; files?: { path: string; type: string }[] }[];
  };
  const items = manifest.items.filter((item) => item.type !== "registry:theme");
  const themes = manifest.items.filter((item) => item.type === "registry:theme");

  // 2. Serve it.
  server = await serveDir(registryOut, PORT);

  // 3. A fresh app with a plain shadcn theme and a custom `ui` alias.
  cpSync(join(here, "fixture"), app, { recursive: true });
  await run("npm", ["install", "--no-audit", "--no-fund"], app);

  // 4. Install every item.
  const urls = items.map((item) => `${BASE_URL}/r/${item.name}.json`);
  await run("npx", ["shadcn", "add", ...urls, "--yes", "--overwrite"], app);

  // 4b. Every package is there now, so these run beside the steps that follow. Step 7 has the results.
  beside = Promise.allSettled([lintInstalled(app), addBesideShadcn(shadcnApp, app)]);

  // 5. Files land on the user's aliases and bring the tokens they need. Every one keeps the same
  // rule, but for the block's: those go to a folder of their own, and are looked at below.
  const folders: Record<string, string> = {
    "registry:ui": "src/ui",
    "registry:hook": "src/hooks",
    "registry:lib": "src/lib",
  };
  const written = items
    .filter((item) => item.type !== "registry:block")
    .flatMap((item) => item.files ?? [])
    .map(({ path, type }) => {
      const folder = folders[type];
      if (!folder) throw new Error(`no folder for ${path}, which is a ${type}`);
      const file = `${folder}/${basename(path)}`;
      const at = join(app, file);
      return [file, existsSync(at) ? readFileSync(at, "utf8") : undefined] as const;
    });
  const broken = installedProblems(new Map(written), serverSafe);
  if (broken.length > 0) throw new Error(broken.join("\n"));
  expectFile(app, "src/ui/dialog.tsx", (text) => {
    if (!text.includes('from "@/lib/dialog-frame"')) return 'does not import "@/lib/dialog-frame"';
    if (text.includes("@/registry/")) return "still imports from @/registry/";
    return undefined;
  });
  expectFile(app, "src/ui/alert-dialog.tsx", (text) =>
    text.includes('from "@/lib/dialog-frame"') ? undefined : 'does not import "@/lib/dialog-frame"',
  );
  expectFile(app, "src/ui/drawer.tsx", (text) =>
    text.includes('from "@/lib/dialog-frame"') ? undefined : 'does not import "@/lib/dialog-frame"',
  );
  expectFile(app, "src/ui/popover.tsx", (text) => {
    if (!text.includes('from "@/lib/popup-styles"')) return 'does not import "@/lib/popup-styles"';
    if (!text.includes('from "@/lib/keep-open-on-toast-press"'))
      return 'does not import "@/lib/keep-open-on-toast-press"';
    return undefined;
  });
  expectFile(app, "src/ui/tooltip.tsx", (text) =>
    text.includes('from "@/lib/popup-styles"') ? undefined : 'does not import "@/lib/popup-styles"',
  );
  expectFile(app, "src/ui/preview-card.tsx", (text) =>
    text.includes('from "@/lib/popup-styles"') ? undefined : 'does not import "@/lib/popup-styles"',
  );
  expectFile(app, "src/ui/menu.tsx", (text) =>
    text.includes('from "@/lib/popup-styles"') ? undefined : 'does not import "@/lib/popup-styles"',
  );
  expectFile(app, "src/ui/context-menu.tsx", (text) =>
    text.includes('from "@/lib/popup-styles"') ? undefined : 'does not import "@/lib/popup-styles"',
  );
  expectFile(app, "src/ui/field.tsx", (text) =>
    text.includes('from "@/lib/label-classes"')
      ? undefined
      : 'does not import "@/lib/label-classes"',
  );
  expectFile(app, "src/ui/slider.tsx", (text) =>
    text.includes('from "@/lib/label-classes"')
      ? undefined
      : 'does not import "@/lib/label-classes"',
  );
  expectFile(app, "src/ui/progress.tsx", (text) =>
    text.includes('from "@/lib/label-classes"')
      ? undefined
      : 'does not import "@/lib/label-classes"',
  );
  expectFile(app, "src/ui/select.tsx", (text) => {
    if (!text.includes('from "@/lib/popup-styles"')) return 'does not import "@/lib/popup-styles"';
    if (!text.includes('from "@/lib/label-classes"'))
      return 'does not import "@/lib/label-classes"';
    if (!text.includes('from "@/lib/field-styles"')) return 'does not import "@/lib/field-styles"';
    if (!text.includes('from "@/hooks/use-form-reset"'))
      return 'does not import "@/hooks/use-form-reset"';
    return undefined;
  });
  expectFile(app, "src/ui/combobox.tsx", (text) =>
    text.includes('from "@/lib/popup-styles"') ? undefined : 'does not import "@/lib/popup-styles"',
  );
  expectFile(app, "src/ui/toggle-group.tsx", (text) =>
    text.includes('from "@/lib/toggle-style"') ? undefined : 'does not import "@/lib/toggle-style"',
  );
  expectFile(app, "src/ui/button.tsx", (text) =>
    text.includes('from "@/lib/button-variants"')
      ? undefined
      : 'does not import "@/lib/button-variants"',
  );
  expectFile(app, "src/lib/button-variants.ts", (text) =>
    startsWithUseClient(text) ? 'must not start with "use client"' : undefined,
  );
  expectFile(app, "src/ui/pagination.tsx", (text) =>
    text.includes('from "@/lib/button-variants"')
      ? undefined
      : 'does not import "@/lib/button-variants"',
  );
  // Pagination doesn't import its range helper: the item ships it beside the component.
  expectFile(app, "src/lib/pagination-range.ts", (text) =>
    startsWithUseClient(text) ? 'must not start with "use client"' : undefined,
  );
  expectFile(app, "src/ui/input.tsx", (text) =>
    text.includes('from "@/lib/merge-class-name"')
      ? undefined
      : 'does not import "@/lib/merge-class-name"',
  );
  expectFile(app, "src/lib/merge-class-name.ts", (text) =>
    startsWithUseClient(text) ? 'must not start with "use client"' : undefined,
  );
  expectFile(app, "src/lib/hold-hidden-inputs.ts", (text) =>
    startsWithUseClient(text) ? 'must not start with "use client"' : undefined,
  );
  // This holds only because shadcn 4.24.1 keeps "use client"; under `rsc: false`. If it fails,
  // the CLI dropped the directive, and copied hooks would break in server components.
  expectFile(app, "src/hooks/use-in-view.ts", (text) =>
    startsWithUseClient(text) ? undefined : 'must start with "use client"',
  );
  expectFile(app, "src/ui/card.tsx", (text) =>
    text.includes('from "@/hooks/use-part"') ? undefined : 'does not import "@/hooks/use-part"',
  );
  // Card and the other parts that only draw markup are server components, and use-part with them.
  expectFile(app, "src/hooks/use-part.ts", (text) =>
    startsWithUseClient(text) ? 'must not start with "use client"' : undefined,
  );
  expectFile(app, "src/ui/alert.tsx", (text) =>
    text.includes('from "@/lib/status-styles"')
      ? undefined
      : 'does not import "@/lib/status-styles"',
  );
  expectFile(app, "src/ui/badge.tsx", (text) =>
    text.includes('from "@/lib/status-styles"')
      ? undefined
      : 'does not import "@/lib/status-styles"',
  );
  expectFile(app, "src/ui/toast.tsx", (text) => {
    for (const path of ["@/lib/status-styles", "@/lib/button-variants"]) {
      if (!text.includes(`from "${path}"`)) return `does not import "${path}"`;
    }
    return undefined;
  });
  expectFile(app, "src/lib/status-styles.ts", (text) =>
    startsWithUseClient(text) ? 'must not start with "use client"' : undefined,
  );
  expectFile(app, "src/index.css", (text) =>
    text.includes("--glow-1") ? undefined : "lacks --glow-1",
  );
  expectFile(app, "src/ui/chart-parts.tsx", (text) => {
    if (!startsWithUseClient(text)) return 'must start with "use client"';
    for (const path of ["@/lib/chart-utils", "@/lib/popup-styles"]) {
      if (!text.includes(`from "${path}"`)) return `does not import "${path}"`;
    }
    return undefined;
  });
  expectFile(app, "src/lib/chart-utils.ts", (text) =>
    startsWithUseClient(text) ? 'must not start with "use client"' : undefined,
  );
  expectFile(app, "src/ui/line-chart.tsx", (text) => {
    for (const path of ["@/ui/chart-parts", "@/lib/chart-utils", "@/hooks/use-part"]) {
      if (!text.includes(`from "${path}"`)) return `does not import "${path}"`;
    }
    return undefined;
  });
  expectFile(app, "src/ui/bar-chart.tsx", (text) => {
    for (const path of ["@/ui/chart-parts", "@/lib/chart-utils"]) {
      if (!text.includes(`from "${path}"`)) return `does not import "${path}"`;
    }
    return undefined;
  });
  expectFile(app, "src/ui/donut-chart.tsx", (text) => {
    for (const path of ["@/hooks/use-format-locale", "@/lib/chart-utils"]) {
      if (!text.includes(`from "${path}"`)) return `does not import "${path}"`;
    }
    return undefined;
  });
  expectFile(app, "src/ui/sparkline.tsx", (text) => {
    for (const path of ["@/lib/chart-utils", "@/hooks/use-part"]) {
      if (!text.includes(`from "${path}"`)) return `does not import "${path}"`;
    }
    return undefined;
  });
  // The block's two files stay together, beside the user's own components, and its one "glowyx-ui"
  // import becomes one import per copied component.
  const block = "src/components/analytics-dashboard/analytics-dashboard";
  const leftOver = (text: string) => {
    for (const source of ["glowyx-ui", "@/registry/"]) {
      if (text.includes(source)) return `still holds ${source}`;
    }
    return undefined;
  };
  expectFile(app, `${block}.tsx`, (text) => {
    for (const path of ["@/ui/card", "@/ui/line-chart"]) {
      if (!text.includes(`from "${path}"`)) return `does not import "${path}"`;
    }
    return leftOver(text);
  });
  expectFile(app, `${block}-data.ts`, (text) =>
    startsWithUseClient(text) ? 'must not start with "use client"' : leftOver(text),
  );
  // Alert alone must bring its status colours: without them `bg-success` draws nothing. The items
  // must also bring --destructive-foreground, which shadcn's own theme lacks: without it
  // `text-destructive-foreground` draws nothing. chart-utils must bring the chart colours,
  // because the charts read them through var(--chart-<n>).
  expectFile(app, "src/index.css", (text) => {
    const names = ["success", "warning", "info", "destructive-foreground"];
    for (const name of [...names, "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"]) {
      const declared = (block: RegExp) => new RegExp(`${block.source}[^}]*--${name}:`).test(text);
      if (!declared(/:root\s*\{/) || !declared(/\.dark\s*\{/)) return `lacks --${name}`;
      if (!new RegExp(`@theme inline\\s*\\{[^}]*--color-${name}:\\s*var\\(--${name}\\)`).test(text))
        return `lacks --color-${name} in @theme inline`;
    }
    return undefined;
  });

  // 5b. The theme goes in last, so the check above sees what the effects bring on their own.
  // Its radius must land in :root, where it overrides the value shadcn init wrote, and the corners
  // that follow from it in @theme inline. The rest is what the theme sets for both modes.
  const themeUrls = themes.map((item) => `${BASE_URL}/r/${item.name}.json`);
  await run("npx", ["shadcn", "add", ...themeUrls, "--yes", "--overwrite"], app);
  expectFile(app, "src/index.css", (text) => {
    if (!/:root\s*\{[^}]*--radius:\s*1rem;/.test(text)) return "has no --radius: 1rem in :root";
    if (!/@theme inline\s*\{[^}]*--radius-xl:\s*calc\(var\(--radius\) \* 1\.25\);/.test(text))
      return "has no --radius-xl of 1.25 times --radius in @theme inline";
    for (const name of [
      "--sidebar",
      "--overlay",
      "--popup-shadow",
      "--glow-dark",
      "color-scheme",
    ]) {
      for (const block of [":root", "\\.dark"]) {
        if (!new RegExp(`${block}\\s*\\{[^}]*\\s${name}:`).test(text))
          return `lacks ${name} in ${block.replaceAll("\\", "")}`;
      }
    }
    return undefined;
  });

  // 5c. The fixture's main.tsx imports every installed file, so step 6 compiles all of them.
  const main = readFileSync(join(app, "src/main.tsx"), "utf8");
  for (const [dir, alias, extension] of [
    ["src/ui", "@/ui", ".tsx"],
    ["src/hooks", "@/hooks", ".ts"],
  ] as const) {
    for (const file of readdirSync(join(app, dir)).filter((name) => name.endsWith(extension))) {
      const stem = basename(file, extension);
      if (!main.includes(`from "${alias}/${stem}"`))
        throw new Error(`src/main.tsx does not import ${alias}/${stem}`);
    }
  }

  // 6. The app type-checks and builds.
  await run("npx", ["tsc", "--noEmit"], app);
  await run("npx", ["vite", "build"], app);
  expectBuiltCss(app, ".bg-success");
  expectBuiltCss(app, ".text-destructive-foreground");

  // 7. The installed files lint clean, and shadcn's own components keep working beside them.
  for (const result of await beside) {
    if (result.status === "rejected") throw result.reason;
  }

  console.log(`\nregistry check passed (${items.length + themes.length} items)`);
} catch (error) {
  // What ran beside may have failed as well, whichever came first.
  const failures = new Set([error]);
  for (const result of (await beside) ?? []) {
    if (result.status === "rejected") failures.add(result.reason);
  }
  for (const failure of failures) {
    const message = failure instanceof Error ? failure.message : String(failure);
    console.error(`\nregistry check failed: ${message}`);
  }
  if (keep) console.error(`apps kept at ${app} and ${shadcnApp}`);
  process.exitCode = 1;
} finally {
  await server?.close();
  rmSync(registryOut, { recursive: true, force: true });
  if (!keep) {
    // First the app whose node_modules is a link to the other's.
    rmSync(shadcnApp, { recursive: true, force: true });
    rmSync(app, { recursive: true, force: true });
  }
}
