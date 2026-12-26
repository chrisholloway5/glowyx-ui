// @vitest-environment jsdom
import { Blob as NodeBlob } from "node:buffer";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FromWindow } from "../../apps/figma/src/talk.ts";
import { repo } from "../items/load.ts";
import { smallKit } from "./small-kit.ts";

const html = readFileSync(join(repo, "apps/figma/src/ui/window.html"), "utf8");
const byId = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const boxes = () => [...document.querySelectorAll<HTMLInputElement>("[name=part]")];

/** Opens the plugin's window with a kit in it, and gives what it sends to the main code. */
async function open(head: string): Promise<FromWindow[]> {
  document.body.innerHTML = /<body>([\s\S]*)<\/body>/.exec(html)?.[1] ?? "";
  byId("kit").textContent = JSON.stringify({ head });
  const sent: FromWindow[] = [];
  vi.spyOn(window.parent, "postMessage").mockImplementation((message: unknown) => {
    sent.push((message as { pluginMessage: FromWindow }).pluginMessage);
  });
  vi.resetModules();
  await import("../../apps/figma/src/ui/window.ts");
  return sent;
}

describe("the plugin's window", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    // The one of jsdom has no stream to unpack.
    vi.stubGlobal("Blob", NodeBlob);
  });

  it("asks for only what is ticked, and one tick takes all others away", async () => {
    const { parts: _, iconSets: __, ...head } = smallKit();
    const sent = await open(deflateRawSync(JSON.stringify(head)).toString("base64"));
    await vi.waitFor(() => expect(byId<HTMLButtonElement>("go").disabled).toBe(false));
    expect(boxes().map(({ checked }) => checked)).toEqual([true, true, true]);
    const all = byId<HTMLInputElement>("all");
    all.click();
    expect(boxes().some(({ checked }) => checked)).toBe(false);
    document.querySelector<HTMLInputElement>('[value="category:forms"]')?.click();
    expect([all.checked, all.indeterminate]).toEqual([false, true]);
    byId("go").click();
    expect(sent).toEqual([
      { is: "make", wish: { icons: false, components: ["button"], dark: true } },
    ]);
  });

  it("says so when it can't read its kit, and doesn't stay silent", async () => {
    await open("no kit");
    await vi.waitFor(() => expect(byId("outcome").hidden).toBe(false));
    expect(byId("summary").textContent).toMatch(/can't be read/);
  });
});
