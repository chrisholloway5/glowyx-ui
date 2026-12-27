import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Report } from "../../apps/figma/src/make.ts";
import type { FromWindow, ToWindow } from "../../apps/figma/src/talk.ts";
import { Asking } from "../../apps/figma/src/talk.ts";
import { unpack } from "../../apps/figma/src/ui/unpack.ts";
import { buildPlugin, PACKED, pack, partsOf } from "./plugin.ts";
import { smallKit } from "./small-kit.ts";
import { makeStandIn } from "./stand-in/figma.ts";

describe("the kit's data", () => {
  it("comes out of the window as it went in", async () => {
    const part = { words: 'Größe „14“ </script> $& "', sizes: [0.5, 1e-5] };
    expect(await unpack(pack(part))).toEqual(part);
  });

  it("is in parts that the main code asks for one by one", async () => {
    const kit = smallKit();
    const parts = partsOf(kit);
    expect(Object.keys(parts)).toEqual([
      "head",
      "icons/shapes",
      "component/button",
      "component/card",
    ]);
    const { parts: _, iconSets: __, ...head } = kit;
    expect(await unpack(parts.head)).toEqual(head);
    expect(await unpack(parts["component/button"] ?? "")).toEqual(kit.parts.button);
  });
});

describe("the main code", () => {
  it("gets a part when it asks for it, and hears when there is none", async () => {
    const asked: string[] = [];
    const answers: Record<string, FromWindow> = {
      head: { is: "part", name: "head", data: "the head" },
      "component/button": { is: "part", name: "component/button", data: "the button" },
      "component/card": { is: "missing", name: "component/card", why: "it can't be unpacked" },
    };
    const asking: Asking = new Asking((message: ToWindow) => {
      if (message.is !== "need") return;
      asked.push(message.name);
      const answer = answers[message.name];
      if (answer) queueMicrotask(() => asking.hear(answer));
    });
    const source = await asking.source();
    expect(source.head).toBe("the head");
    expect(await source.component("button")).toBe("the button");
    await expect(source.component("card")).rejects.toThrow("it can't be unpacked");
    expect(asked).toEqual(["head", "component/button", "component/card"]);
  });
});

describe("the built plugin", () => {
  let folder = "";
  const file = (name: string) => readFileSync(join(folder, name), "utf8");
  beforeAll(async () => {
    folder = mkdtempSync(join(tmpdir(), "kit-"));
    await buildPlugin(smallKit(), folder);
  }, 60_000);
  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  it("reaches no address, and has the files its manifest names", () => {
    const manifest = JSON.parse(file("manifest.json"));
    expect(manifest).toMatchObject({
      editorType: ["figma"],
      documentAccess: "dynamic-page",
      networkAccess: { allowedDomains: ["none"] },
    });
    expect(file(manifest.main)).not.toMatch(/\bfetch\(|XMLHttpRequest/);
    expect(file(manifest.ui)).toContain("<body");
  });

  it("comes with a readme and the licences, and as one file to hand on", () => {
    expect(file("LICENSES.txt")).toMatch(
      /^Required Notice: [\s\S]+PolyForm Noncommercial[\s\S]+Lucide[\s\S]+ISC License/,
    );
    expect(file("README.txt")).toBe(
      readFileSync(join(import.meta.dirname, "../../apps/figma/README.md"), "utf8"),
    );
    const packed = readFileSync(join(folder, `${PACKED}.zip`), "latin1");
    for (const name of ["manifest.json", "code.js", "ui.html", "README.txt", "LICENSES.txt"])
      expect(packed).toContain(`${PACKED}/${name}`);
  });

  it("holds the kit in its window, whole, and nothing that would end a script early", async () => {
    const page = file("ui.html");
    const [, data = ""] = /type="application\/json">(.*?)<\/script>/s.exec(page) ?? [];
    expect(JSON.parse(data)).toEqual(partsOf(smallKit()));
    expect(page.match(/<\/script>/g)).toHaveLength(2);
  });

  it("asks nothing of Figma's small engine that is newer than it reads", () => {
    const code = file("code.js");
    // What the build turns into older code. A private field or "??" left in it would stop the plugin.
    expect(code).not.toMatch(/\?\?=|\?\.\[|\bthis\.#/);
  });

  it("has no words in its main code that Figma takes for loading a module, not even in a comment", () => {
    expect(file("code.js")).not.toMatch(/^(.*)\bimport\s*(\(|\/\/|\/\*|<!--|-->)/m);
  });

  it("makes the kit with nothing but the language, a clock and Figma", async () => {
    const { figma, document } = makeStandIn();
    const parts = partsOf(smallKit());
    const report = await new Promise<Report>((done, failed) => {
      const ui = {
        onmessage: (_: FromWindow) => {},
        /** The window: it hands over a part when it is asked for one. */
        async postMessage(message: ToWindow) {
          if (message.is === "need")
            ui.onmessage({
              ...{ is: "part", name: message.name },
              data: await unpack(parts[message.name] ?? ""),
            });
          if (message.is === "done") done(message.report);
          if (message.is === "failed") failed(new Error(message.why));
        },
      };
      const more = { ui, showUI: () => {}, commitUndo: () => {} };
      // A context has what the language has, and neither TextEncoder nor structuredClone, as in Figma.
      runInNewContext(file("code.js"), {
        ...{ figma: Object.assign(figma, more), __html__: file("ui.html") },
        setTimeout,
      });
      ui.onmessage({ is: "make", wish: { icons: true, components: "all", dark: true } });
    });
    expect(report).toMatchObject({ icons: 2, components: 2, notes: [], stopped: false });
    expect(document.pages).toHaveLength(4);
  });
});
