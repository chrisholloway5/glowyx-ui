import { act, renderHook } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { useFormatLocale } from "./use-format-locale.js";

function Probe({ locale }: { locale?: string }) {
  return <p>{new Intl.NumberFormat(useFormatLocale(locale)).format(1840)}</p>;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useFormatLocale", () => {
  it("gives the caller's locale at once", () => {
    expect(renderToString(<Probe locale="de-DE" />)).toContain("1.840");
    const seen: unknown[] = [];
    renderHook(() => seen.push(useFormatLocale("de-DE")));
    expect(new Set(seen)).toEqual(new Set(["de-DE"]));
  });

  it("hydrates without a mismatch in another locale", async () => {
    const html = renderToString(<Probe />);
    expect(html).toContain("1,840");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    // Also when the test fails, or what it leaves would break the next one.
    onTestFinished(() => container.remove());

    const Original = Intl.NumberFormat;
    // A call with no locale formats in German, as a visitor's browser might.
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "NumberFormat").mockImplementation(German);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const onRecoverableError = vi.fn();
    await act(async () => {
      hydrateRoot(container, <Probe />, { onRecoverableError });
    });
    expect(consoleError).not.toHaveBeenCalled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(container).toHaveTextContent("1.840");
  });
});
