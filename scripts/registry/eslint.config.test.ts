import { join } from "node:path";
import { ESLint } from "eslint";
import { expect, it, vi } from "vitest";

const eslint = new ESLint({
  cwd: import.meta.dirname,
  overrideConfigFile: join(import.meta.dirname, "eslint.config.mjs"),
});

async function lint(filePath: string, code: string): Promise<string[]> {
  const results = await eslint.lintText(code, { filePath });
  return results.flatMap(({ messages }) => messages.map((message) => message.message));
}

// The first call for a kind of file loads its parser, which can take longer than a test may on a busy machine.
vi.setConfig({ testTimeout: 60_000 });

it("reads a generic arrow function in a .ts file, where it can't be a JSX tag", async () => {
  expect(await lint("first.ts", "export const first = <T>(items: T[]) => items[0];\n")).toEqual([]);
});

it("reads JSX and types in a .tsx file, and holds it to the rules of hooks", async () => {
  const component = (body: string) =>
    `import { useId } from "react";\nexport function Name({ on }: { on: boolean }) {\n${body}\n}\n`;
  const right = component("const id = useId();\nreturn on ? <p id={id} /> : null;");
  const wrong = component("if (!on) return null;\nreturn <p id={useId()} />;");
  expect(await lint("name.tsx", right)).toEqual([]);
  expect(await lint("name.tsx", wrong)).toEqual([
    expect.stringContaining('React Hook "useId" is called conditionally'),
  ]);
});
