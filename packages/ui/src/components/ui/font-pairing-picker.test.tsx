import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerIntersection } from "../../../test/observers.js";
import {
  applyFontPairing,
  FontPairingPicker,
  type FontPairingPickerProps,
  FontPairingPreview,
} from "./font-pairing-picker.js";

const latin = ["Latin"];
let made = 0;
/** Fonts of its own for each test: what a page has loaded stays loaded. */
function listed() {
  made++;
  const font = (
    id: string,
    { kind = "sans" as "sans" | "serif" | "mono", scripts = latin, weights = [400, 600] } = {},
  ) => ({ id, family: `${id} ${made}`, class: kind, scripts, weights });
  return [
    font("Harbour", { kind: "serif" }),
    font("Quay"),
    font("Rope", { kind: "mono" }),
    font("Poster", { weights: [400] }),
    font("Ganga", { scripts: ["Devanagari", "Latin"] }),
  ];
}
const pairings = [
  { id: "letter", title: "Letter", heading: "Harbour", body: "Quay", mono: "Rope", suits: "notes" },
  { id: "plain", title: "Plain", heading: "Quay", body: "Quay", mono: "Rope", suits: "tools" },
  {
    id: "news",
    title: "News",
    heading: "Poster",
    body: "Quay",
    mono: "Rope",
    script: "Ganga",
    suits: "news in Hindi",
  },
];

/** The browser's fonts, which jsdom lacks. Each is there once its \`give\` is called. */
const waiting = new Map<string, (isThere: boolean) => void>();
beforeEach(() => {
  waiting.clear();
  vi.stubGlobal(
    "FontFace",
    class {
      weight = "400";
      style = "normal";
      constructor(public family: string) {}
      load() {
        return new Promise((resolve, reject) => {
          const name = this.family.replace(/ \d+$/, "");
          const before = waiting.get(name);
          waiting.set(name, (isThere) => {
            before?.(isThere);
            if (isThere) resolve(this);
            else reject(new Error("gone"));
          });
        });
      }
    },
  );
  const fonts = Object.assign(new Set<FontFace>(), { check: () => false, load: async () => [] });
  Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "fonts");
});

const come = () => triggerIntersection(sheet(), true);
const give = (name: string, isThere = true) =>
  waitFor(() => {
    const now = waiting.get(name);
    if (!now) throw new Error(`Nobody asked for ${name}`);
    now(isThere);
  });
const source = ({ family, weight }: { family: string; weight: number }) =>
  `/fonts/${family}-${weight}.woff2`;
const sheet = (at = 0) =>
  document.querySelectorAll<HTMLElement>("[data-slot=font-pairing-preview]")[at] as HTMLElement;
const titleOf = (element: HTMLElement) =>
  element.querySelector<HTMLElement>("[data-slot=font-pairing-preview-title]") as HTMLElement;

function Picker(props: Partial<Omit<FontPairingPickerProps, "ref">>) {
  const [fonts] = useState(listed);
  return <FontPairingPicker aria-label="Fonts" {...{ pairings, fonts }} {...props} />;
}

describe("FontPairingPicker", () => {
  it("is a radio group whose choices are named by title and fonts, and the arrows choose", async () => {
    const onValueChange = vi.fn();
    render(<Picker defaultValue="letter" onValueChange={onValueChange} name="fonts" />);
    const group = screen.getByRole("radiogroup", { name: "Fonts" });
    const letter = screen.getByRole("radio", { name: "Letter" });
    expect(letter).toHaveAccessibleDescription(/^Harbour \d+ with Quay \d+$/);
    expect(screen.getByRole("radio", { name: "Plain" })).toHaveAccessibleDescription(/^Quay \d+$/);
    expect(letter).toBeChecked();
    act(() => letter.focus());
    await userEvent.keyboard("{ArrowDown}");
    expect(onValueChange.mock.calls[0]?.[0]).toBe("plain");
    expect(group.querySelector("[data-slot=font-pairing-preview] :is(a, button)")).toBeNull();
    await expectNoA11yViolations(group);
  });

  it("asks for no font before a card is near, and changes once with all of them", async () => {
    const asked = vi.fn(source);
    render(<Picker pairings={pairings.slice(0, 1)} source={asked} />);
    await act(async () => {});
    expect(asked).not.toHaveBeenCalled();
    const before = titleOf(sheet()).style.fontFamily;
    expect(before).not.toContain("Harbour");
    come();
    await give("Harbour");
    await act(async () => {});
    // Half a pair is never shown.
    expect(titleOf(sheet()).style.fontFamily).toBe(before);
    expect(sheet()).toHaveAttribute("data-status", "loading");
    await give("Quay");
    await waitFor(() => expect(sheet()).toHaveAttribute("data-status", "ready"));
    expect(titleOf(sheet()).style.fontFamily).toContain("Harbour");
    expect(sheet().style.fontFamily).toContain("Quay");
    // The article shows no code, so its font isn't fetched.
    expect(waiting.has("Rope")).toBe(false);
  });

  it("says that a font didn't come, and asks again without choosing the card", async () => {
    const onValueChange = vi.fn();
    render(
      <Picker pairings={pairings.slice(1, 2)} source={source} onValueChange={onValueChange} />,
    );
    come();
    await give("Quay", false);
    const again = await screen.findByRole("button", { name: "Try again" });
    expect(screen.getByRole("radio")).toHaveAccessibleDescription(/Shown in a stand-in font/);
    waiting.clear();
    await userEvent.click(again);
    await give("Quay");
    await waitFor(() => expect(sheet()).toHaveAttribute("data-status", "ready"));
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("says which pairs can't write the page's language, and sets words in the font for it", () => {
    render(<Picker lang="hi" sample={{ title: "नमस्ते", text: "सुबह की चाय" }} />);
    expect(screen.getByRole("radio", { name: "Letter" })).toHaveAccessibleDescription(/Latin only/);
    const news = screen.getByRole("radio", { name: "News" });
    expect(news).toHaveAccessibleDescription(
      /^Poster \d+ with Quay \d+, Ganga \d+ for Devanagari$/,
    );
    // Where the words can't be written, one of our own samples stands instead of another font.
    expect(titleOf(sheet(0))).toHaveTextContent("Sunday bread");
    expect(sheet(0)).toHaveAttribute("lang", "en");
    expect(titleOf(sheet(2))).toHaveTextContent("नमस्ते");
    expect(sheet(2)).toHaveAttribute("lang", "hi");
  });

  it("can be out of use, and takes its words in another language", () => {
    render(<Picker disabled labels={{ fonts: (heading) => `Titel in ${heading}` }} />);
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveAttribute("aria-disabled", "true");
      expect(radio).toHaveAccessibleDescription(/^Titel in/);
    }
  });
});

describe("FontPairingPreview", () => {
  it("shows words of one's own, with a line of code only when there is one", () => {
    const { rerender } = render(
      <FontPairingPreview
        pairing={pairings[0] as never}
        fonts={listed()}
        lang="ar"
        sample={{ title: "الطلب في الطريق", text: "غادر هذا الصباح", code: "GB-1042" }}
      />,
    );
    expect(sheet()).toHaveAttribute("dir", "rtl");
    expect(screen.getByText("GB-1042")).toBeInTheDocument();
    rerender(<FontPairingPreview pairing={pairings[0] as never} fonts={listed()} />);
    expect(sheet()).toHaveAttribute("lang", "en");
    expect(sheet()).toHaveTextContent("Sunday bread");
    expect(document.querySelector("[data-slot=font-pairing-preview-code]")).toBeNull();
  });

  it("keeps a font without a bold as it is", () => {
    render(<FontPairingPreview pairing={pairings[2] as never} fonts={listed()} />);
    expect(titleOf(sheet()).style.fontWeight).toBe("400");
  });

  it("draws the finished thing on a server", () => {
    const html = renderToString(<FontPairingPreview pairing={pairings[0] as never} fonts={[]} />);
    expect(html).toContain("Sunday bread");
  });
});

describe("applyFontPairing", () => {
  it("sets the variables, and takes off what it has set", async () => {
    const element = document.createElement("div");
    const fonts = listed();
    const undo = await applyFontPairing(pairings[0] as never, element, { fonts });
    const read = (name: string) => element.style.getPropertyValue(name);
    expect(read("--font-heading")).toMatch(/^"Harbour \d+", "Harbour \d+ Variable", ui-serif/);
    expect(read("--font-sans")).toMatch(/^"Quay/);
    expect(read("--font-mono")).toMatch(/^"Rope/);
    undo();
    expect(element.getAttribute("style") ?? "").toBe("");
  });

  it("puts the font for another script behind the Latin one, and leaves code alone when told to", async () => {
    const element = document.createElement("div");
    await applyFontPairing(pairings[2] as never, element, { fonts: listed(), mono: false });
    const body = element.style.getPropertyValue("--font-sans");
    expect(body).toMatch(/^"Quay \d+", "Quay \d+ Variable", "Ganga \d+"/);
    expect(element.style.getPropertyValue("--font-mono")).toBe("");
  });

  it("changes nothing when a font fails, and the last call wins", async () => {
    const element = document.createElement("div");
    const fonts = listed();
    await expect(
      applyFontPairing(pairings[0] as never, element, { fonts, source: () => null }),
    ).rejects.toThrow("no address");
    expect(element.style.length).toBe(0);
    const slow = applyFontPairing(pairings[0] as never, element, { fonts: listed(), source });
    const undoFast = await applyFontPairing(pairings[1] as never, element, { fonts });
    const body = element.style.getPropertyValue("--font-sans");
    await give("Harbour");
    await give("Quay");
    await give("Rope");
    const undoSlow = await slow;
    undoSlow();
    expect(element.style.getPropertyValue("--font-sans")).toBe(body);
    undoFast();
    expect(element.style.length).toBe(0);
  });

  it("can still take a pairing off when the next one didn't come", async () => {
    const element = document.createElement("div");
    const fonts = listed();
    const undo = await applyFontPairing(pairings[0] as never, element, { fonts });
    await expect(
      applyFontPairing(pairings[1] as never, element, { fonts, source: () => null }),
    ).rejects.toThrow("no address");
    expect(element.style.getPropertyValue("--font-heading")).toMatch(/^"Harbour/);
    undo();
    expect(element.style.length).toBe(0);
  });

  it("gives back what the element had before the first pairing", async () => {
    const element = document.createElement("div");
    element.style.setProperty("--font-sans", "Verdana");
    element.style.setProperty("--font-mono", "Courier");
    const fonts = listed();
    const read = (name: string) => element.style.getPropertyValue(name);
    const undoFirst = await applyFontPairing(pairings[0] as never, element, { fonts });
    const undo = await applyFontPairing(pairings[1] as never, element, { fonts, mono: false });
    expect(read("--font-sans")).toMatch(/^"Quay/);
    expect(read("--font-mono")).toBe("Courier");
    undoFirst();
    expect(read("--font-sans")).toMatch(/^"Quay/);
    undo();
    undo();
    expect([read("--font-sans"), read("--font-mono"), read("--font-heading")]).toEqual([
      "Verdana",
      "Courier",
      "",
    ]);
  });
});
