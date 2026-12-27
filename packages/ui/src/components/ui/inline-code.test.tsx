import { render } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { Code } from "./inline-code.js";

const code = () => document.querySelector("[data-slot=inline-code]") as HTMLElement;
/** The text with a bar at each place where a line may break. */
const breaks = () =>
  code()
    .innerHTML.replaceAll("<wbr>", "|")
    .replace(/<[^>]+>/g, "");

it("is code that reads left to right and isn't translated", () => {
  render(<Code>npm run build</Code>);
  expect(code().localName).toBe("code");
  expect(code()).toHaveAttribute("dir", "ltr");
  expect(code()).toHaveAttribute("translate", "no");
  expect(code().textContent).toBe("npm run build");
});

describe("where it breaks", () => {
  it.each([
    ["src/components/ui/button.tsx", "src/|components/|ui/|button.tsx"],
    ["https://example.org/docs/start", "https://|example.|org/|docs/|start"],
    ["/usr/local/share/.config", "/usr/|local/|share/|.config"],
    ["MAX_UPLOAD_SIZE_IN_BYTES", "MAX_|UPLOAD_|SIZE_|IN_|BYTES"],
    ["C:\\Program\\Settings.json", "C:\\|Program\\|Settings.json"],
  ])("%s", (path, expected) => {
    render(<Code>{path}</Code>);
    expect(breaks()).toBe(expected);
    expect(code().textContent).toBe(path);
  });

  it("keeps a short option whole", () => {
    render(<Code>npm i --save-dev -g vitest</Code>);
    const whole = [...code().querySelectorAll("[data-slot=inline-code-word]")];
    expect(whole.map((word) => word.textContent)).toEqual(["--save-dev", "-g"]);
    expect(breaks()).toBe("npm i --save-dev -g vitest");
  });

  it("takes text and a value beside it for one path, and leaves elements alone", () => {
    const folder = "components";
    render(
      <Code>
        src/{folder}/<b>button.tsx</b>
      </Code>,
    );
    expect(breaks()).toBe("src/|components/button.tsx");
    expect(code().querySelector("b")).toHaveTextContent("button.tsx");
  });

  it("stays on one line with wrap none", () => {
    render(<Code wrap="none">src/components/ui/button.tsx</Code>);
    expect(code()).toHaveClass("whitespace-pre");
    expect(code().querySelector("wbr")).toBeNull();
  });
});

it.each(["/", "\\", "-", "."])("reads a long row of %s at once", (sign) => {
  const text = `a${sign.repeat(100_000)}bc`;
  const began = performance.now();
  render(<Code>{text}</Code>);
  expect(performance.now() - began).toBeLessThan(1000);
  expect(code().textContent).toBe(text);
  expect(code().querySelectorAll("wbr")).toHaveLength(sign === "/" || sign === "\\" ? 1 : 0);
});

it("can be a variable or a program's answer, with no words and with the caller's classes", () => {
  const ref = createRef<HTMLElement>();
  const { rerender } = render(
    <Code ref={ref} render={<samp />} tone="error" variant="outline" className="px-2">
      exit 1
    </Code>,
  );
  expect(ref.current).toBe(code());
  expect(code().localName).toBe("samp");
  expect(code()).toHaveClass("px-2");
  expect(code()).not.toHaveClass("px-[0.35em]");
  expect(code().dataset).toMatchObject({ tone: "error", variant: "outline" });
  rerender(<Code />);
  expect(code()).toBeEmptyDOMElement();
});
