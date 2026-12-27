import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldLabel } from "./field.js";
import {
  GeneratedLabel,
  GeneratedLabelContent,
  type GeneratedLabelProps,
  GeneratedSurface,
} from "./generated-label.js";
import { Input } from "./input.js";

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=generated-${name}]`);
const part = (name: string) => slot(name) as HTMLElement;
const spoken = () => part("label-words").textContent;
const day = {
  reviewedAt: "2026-12-12T23:30:00Z",
  locale: "en-GB",
  timeZone: "Asia/Tokyo",
} as const;

const Details = (props: GeneratedLabelProps) => (
  <GeneratedLabel {...props}>
    <GeneratedLabelContent>
      <p>From 214 reviews.</p>
    </GeneratedLabelContent>
  </GeneratedLabel>
);

/** A suggested value in a field, with its label beside the field's. */
function Suggested({ onRevert }: { onRevert?: () => unknown }) {
  const [title, setTitle] = useState("Water damage");
  return (
    <Field>
      <div>
        <FieldLabel>Title</FieldLabel>
        <GeneratedLabel
          state={title === "Water damage" ? "generated" : "edited"}
          onRevert={() => {
            setTitle("Water damage");
            return onRevert?.();
          }}
        />
      </div>
      <Input value={title} onChange={(event) => setTitle(event.target.value)} />
    </Field>
  );
}

afterEach(() => vi.restoreAllMocks());

describe("GeneratedLabel", () => {
  it("is plain text without details, and says more than two letters", async () => {
    const { container } = render(<GeneratedLabel />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(container).toHaveTextContent("AIAI-generated");
    expect(screen.getByText("AI")).toHaveAttribute("aria-hidden", "true");
    expect(spoken()).toBe("AI-generated");
    expect(part("label-tag")).toHaveAttribute("title", "AI-generated");
    await expectNoA11yViolations(container);
  });

  it("is no button for details that aren't there", () => {
    const { rerender } = render(<GeneratedLabel>{null}</GeneratedLabel>);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<GeneratedLabel>{false}</GeneratedLabel>);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("is a button with details, which a press opens and Escape closes", async () => {
    const user = userEvent.setup();
    render(<Details />);
    const button = screen.getByRole("button", { name: "AI-generated, show details" });
    expect(button).toHaveTextContent("AI");
    expect(button).not.toHaveAttribute("title");
    expect(slot("label-content")).toBeNull();
    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard("{Enter}");
    const details = await screen.findByRole("dialog", { name: "AI-generated" });
    expect(details).toHaveTextContent("From 214 reviews.");
    await expectNoA11yViolations(document.body);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(slot("label-content")).toBeNull());
    expect(button).toHaveFocus();
  });

  it("says how it stands, in words", () => {
    const { rerender } = render(<GeneratedLabel state="edited" />);
    expect(spoken()).toBe("AI-generated, edited by a person");
    for (const [props, words] of [
      [{}, "AI-generated, checked by a person"],
      [{ reviewedBy: "" }, "AI-generated, checked by a person"],
      [{ reviewedBy: "Mara Lind" }, "AI-generated, checked by Mara Lind"],
      [day, "AI-generated, checked on 13 Dec 2026"],
      [{ reviewedBy: "Mara Lind", ...day }, "AI-generated, checked by Mara Lind on 13 Dec 2026"],
    ] as const) {
      rerender(<GeneratedLabel state="reviewed" {...props} />);
      expect(spoken()).toBe(words);
      expect(part("label-tag")).toHaveAttribute("title", words);
    }
    // Who and when belong to that state alone.
    rerender(<GeneratedLabel reviewedBy="Mara Lind" {...day} />);
    expect(spoken()).toBe("AI-generated");
  });

  it("shows its state in the tag too, by an icon", () => {
    const { rerender } = render(<GeneratedLabel />);
    expect(slot("label-mark")).toBeNull();
    const plain = part("label-tag").className;
    expect(part("label-tag").style.background).not.toBe("");
    rerender(<GeneratedLabel state="reviewed" />);
    expect(slot("label-mark")).toHaveClass("lucide-check");
    rerender(<GeneratedLabel state="edited" />);
    expect(slot("label-mark")).toHaveClass("lucide-pencil");
    expect(part("label-tag").className).not.toBe(plain);
    expect(part("label-tag").style.background).toBe("");
  });

  it("is an icon with the words for a voice and for paper", () => {
    render(<GeneratedLabel variant="icon" state="edited" />);
    expect(screen.queryByText("AI")).toBeNull();
    expect(slot("label-spark")).toBeInTheDocument();
    expect(spoken()).toBe("AI-generated, edited by a person");
    expect(part("label-print")).toHaveTextContent("AI-generated, edited by a person");
    expect(part("label-print")).toHaveClass("hidden", "print:inline");
  });

  it("is a sentence, which can be your own", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<GeneratedLabel variant="sentence" state="reviewed" />);
    expect(part("label")).toHaveTextContent(/^AI-generated, checked by a person$/);
    rerender(<GeneratedLabel variant="sentence" label="Summed up from 214 reviews" />);
    expect(part("label")).toHaveTextContent(/^Summed up from 214 reviews$/);
    rerender(<Details variant="sentence" label="Summed up from 214 reviews" />);
    await user.click(
      screen.getByRole("button", { name: "Summed up from 214 reviews, show details" }),
    );
    await screen.findByRole("dialog", { name: "Summed up from 214 reviews" });
  });

  it("speaks another language, in the tag and in what is read", () => {
    render(
      <Details
        label="KI"
        state="reviewed"
        reviewedBy="Mara Lind"
        reviewedAt="2026-12-12T09:00:00Z"
        locale="de-DE"
        labels={{
          reviewed: (by, date) => `Von einer KI, geprüft von ${by} am ${date}`,
          showDetails: (words) => `${words}, Einzelheiten`,
        }}
      />,
    );
    expect(screen.getByText("KI")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Von einer KI, geprüft von Mara Lind am 12.12.2026, Einzelheiten",
      }),
    ).toBeInTheDocument();
  });

  it("shows the way back once it is edited, and only where there is one", () => {
    const onRevert = vi.fn();
    const back = () => screen.queryByRole("button", { name: "Back to the generated text" });
    const { rerender } = render(<GeneratedLabel onRevert={onRevert} />);
    expect(back()).toBeNull();
    rerender(<GeneratedLabel state="reviewed" onRevert={onRevert} />);
    expect(back()).toBeNull();
    rerender(<GeneratedLabel state="edited" />);
    expect(back()).toBeNull();
    for (const variant of ["text", "icon", "sentence"] as const) {
      rerender(<GeneratedLabel state="edited" variant={variant} onRevert={onRevert} />);
      expect(back()).toBeInTheDocument();
    }
    expect(back()).toHaveTextContent("Back to the generated text");
    act(() => back()?.click());
    expect(onRevert).toHaveBeenCalledOnce();
  });

  it("puts the text back, and the focus goes on to the field", async () => {
    const user = userEvent.setup();
    render(<Suggested />);
    // The label's words are no part of the field's name.
    const field = screen.getByRole("textbox", { name: "Title" });
    expect(field).toHaveAccessibleName("Title");
    await user.type(field, " in the cellar");
    expect(spoken()).toBe("AI-generated, edited by a person");
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Back to the generated text" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(field).toHaveValue("Water damage");
    expect(spoken()).toBe("AI-generated");
    expect(screen.queryByRole("button")).toBeNull();
    expect(field).toHaveFocus();
  });

  it("waits for a promise, and takes no second press meanwhile", async () => {
    let settle = () => {};
    const onRevert = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve;
        }),
    );
    render(<GeneratedLabel state="edited" onRevert={onRevert} />);
    const back = screen.getByRole("button", { name: "Back to the generated text" });
    act(() => back.click());
    expect(back).toHaveAttribute("aria-busy", "true");
    act(() => back.click());
    expect(onRevert).toHaveBeenCalledOnce();
    await act(async () => settle());
    expect(back).not.toHaveAttribute("aria-busy", "true");
  });

  it("shows markup in its words as the letters it is", () => {
    render(<GeneratedLabel state="reviewed" reviewedBy="<img src=x onerror=alert(1)>" />);
    expect(spoken()).toBe("AI-generated, checked by <img src=x onerror=alert(1)>");
    expect(document.querySelector("img")).toBeNull();
  });

  it("comes from a server, and passes props, className and ref on", () => {
    expect(renderToString(<Details state="reviewed" {...day} />)).toContain("Dec 2026");
    const ref = createRef<HTMLElement>();
    render(<GeneratedLabel ref={ref} id="made" className="ms-2" size="xs" />);
    expect(ref.current).toBe(part("label"));
    expect(part("label")).toHaveAttribute("id", "made");
    expect(part("label")).toHaveClass("ms-2", "select-none");
    expect(part("label")).toHaveAttribute("data-size", "xs");
  });
});

describe("GeneratedLabelContent", () => {
  it("can have a heading of its own", async () => {
    const user = userEvent.setup();
    render(
      <GeneratedLabel>
        <GeneratedLabelContent label="How this was made" className="w-80">
          Meadow 3
        </GeneratedLabelContent>
      </GeneratedLabel>,
    );
    await user.click(screen.getByRole("button"));
    const details = await screen.findByRole("dialog", { name: "How this was made" });
    expect(within(details).getByRole("heading")).toHaveTextContent("How this was made");
    expect(details).toHaveClass("w-80");
  });

  it("says where it belongs when it stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<GeneratedLabelContent>Meadow 3</GeneratedLabelContent>)).toThrow(
      "Glowyx UI: GeneratedLabelContent must be used inside a GeneratedLabel.",
    );
  });
});

describe("GeneratedSurface", () => {
  it("shines while the text is the machine's, and not once a person has edited it", () => {
    const light = () => part("surface").style.backgroundImage;
    const { rerender } = render(<GeneratedSurface>Summary</GeneratedSurface>);
    const full = light();
    expect(full).toContain("radial-gradient");
    expect(part("surface")).toHaveAttribute("data-active");
    rerender(<GeneratedSurface state="reviewed">Summary</GeneratedSurface>);
    expect(light()).toContain("radial-gradient");
    expect(light()).not.toBe(full);
    for (const props of [{ state: "edited" }, { active: false }] as const) {
      rerender(<GeneratedSurface {...props}>Summary</GeneratedSurface>);
      expect(light()).toBe("");
      expect(part("surface")).not.toHaveAttribute("data-active");
    }
  });

  it("lends its light to another element, which keeps what is its own", () => {
    const ref = createRef<HTMLElement>();
    render(
      <GeneratedSurface
        ref={ref}
        className="rounded-lg"
        style={{ width: 200 }}
        render={<Input aria-label="Title" defaultValue="Water damage" />}
      />,
    );
    const field = screen.getByRole("textbox", { name: "Title" });
    expect(ref.current).toBe(field);
    expect(field).toHaveValue("Water damage");
    expect(field).toHaveClass("rounded-lg");
    expect(field.style.width).toBe("200px");
    expect(field.style.backgroundImage).toContain("radial-gradient");
  });
});
