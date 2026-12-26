import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  RegionPicker,
  RegionPickerContent,
  RegionPickerNotice,
  type RegionPickerProps,
  type RegionPickerRegion,
  RegionPickerTrigger,
  type RegionPickerValue,
} from "./region-picker.js";

const regions: RegionPickerRegion[] = [
  { country: "DE", languages: ["de", "en"], currencies: ["EUR"] },
  { country: "CH", languages: ["de", "fr", "it", "en"], currencies: ["CHF", "EUR"] },
  { country: "GB", languages: ["en"], currencies: ["GBP"] },
  { country: "JP", languages: ["ja"], currencies: ["JPY"] },
];
const swiss: RegionPickerValue = { country: "CH", language: "en", currency: "CHF" };

const Picker = (props: Partial<RegionPickerProps>) => (
  <RegionPicker regions={regions} defaultValue={swiss} locale="en" {...props} />
);

function Held() {
  const [value, setValue] = useState(swiss);
  return (
    <>
      <Picker variant="inline" value={value} />
      <button type="button" onClick={() => setValue({ ...swiss, country: "DE" })}>
        Move
      </button>
    </>
  );
}

const trigger = () => screen.getByRole("button", { name: /^Region/ });
const country = () => screen.getByRole("combobox", { name: "Deliver to" });
const language = () => screen.getByRole("combobox", { name: "Language" });
const currency = () => screen.getByRole("combobox", { name: "Currency" });
const save = () => screen.getByRole("button", { name: "Save" });
const note = () => document.querySelector("[data-slot=region-picker-note]")?.textContent ?? "";

async function open() {
  await userEvent.click(trigger());
  return screen.findByRole("dialog", { name: "Region" });
}
async function moveTo(typed: string) {
  await userEvent.clear(country());
  await userEvent.type(country(), typed);
  await screen.findAllByRole("option");
  await userEvent.keyboard("{Enter}");
  // While the list still fades out, the field gets the chosen name back when it has gone, also over what
  // somebody has emptied or typed since (Base UI 1.10). Nobody is that quick by hand.
  await waitFor(() => expect(document.querySelector("[data-slot=combobox-content]")).toBeNull());
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("the button", () => {
  it("says all that is set, and shows it as names or codes", () => {
    const { rerender, container } = render(<Picker />);
    expect(trigger()).toHaveAccessibleName("Region: Switzerland, English, Swiss Franc");
    const seen = () => container.querySelector("[data-slot=region-picker-state]")?.textContent;
    expect(seen()).toBe("Switzerland·English·CHF");
    rerender(
      <Picker>
        <RegionPickerTrigger show="code" />
      </Picker>,
    );
    expect(seen()).toBe("CH·CHF");
    expect(trigger()).toHaveAccessibleName("Region: Switzerland, English, Swiss Franc");
    rerender(
      <Picker>
        <RegionPickerTrigger show="icon" />
      </Picker>,
    );
    expect(seen()).toBeUndefined();
    expect(trigger()).toHaveAccessibleName("Region: Switzerland, English, Swiss Franc");
  });

  it("is only text when there is nothing to choose", () => {
    render(
      <Picker
        regions={[{ country: "GB", languages: ["en"], currencies: ["GBP"] }]}
        defaultValue={undefined}
      />,
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Region: United Kingdom, English, British Pound")).toBeInTheDocument();
  });

  it("hands on its ref, its class and a click of the caller's", async () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    render(
      <Picker>
        <RegionPickerTrigger ref={ref} className="mine" onClick={onClick} />
      </Picker>,
    );
    expect(ref.current).toBe(trigger());
    expect(trigger()).toHaveClass("mine");
    await userEvent.click(trigger());
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("the fields", () => {
  it("keeps language and currency when the new country has them", async () => {
    const onValueChange = vi.fn();
    render(
      <Picker
        defaultValue={{ country: "CH", language: "de", currency: "EUR" }}
        onValueChange={onValueChange}
      />,
    );
    await open();
    await moveTo("Germany");
    expect(country()).toHaveValue("Germany");
    expect(note()).toBe("");
    await userEvent.click(save());
    expect(onValueChange.mock.calls).toEqual([
      [{ country: "DE", language: "de", currency: "EUR" }],
    ]);
  });

  it("says when another field had to change, and until when it did", async () => {
    render(<Picker />);
    await open();
    await moveTo("Japan");
    expect(note()).toBe("Language is now Japanese. Currency is now Japanese Yen.");
    expect(currency()).toHaveTextContent("JPY");
    expect(country()).toHaveAccessibleDescription(note());
    await waitFor(() =>
      expect(
        [...document.querySelectorAll("[aria-live=polite], [role=status]")].map(
          (one) => one.textContent,
        ),
      ).toContain("Language is now Japanese. Currency is now Japanese Yen."),
    );
  });

  it("has what somebody chose again after a country that hadn't it", async () => {
    render(<Picker defaultValue={{ country: "CH", language: "it", currency: "CHF" }} />);
    await open();
    // A slip: with the euro of Germany, Switzerland would go on in euros without a word.
    await moveTo("Germany");
    expect(note()).toBe("Language is now German. Currency is now Euro.");
    await moveTo("Switzerland");
    expect(note()).toBe("Language is now Italian. Currency is now Swiss Franc.");
    // What is chosen here counts just as much as what was set before.
    await userEvent.click(currency());
    await userEvent.click(await screen.findByRole("option", { name: /Euro/ }));
    expect(note()).toBe("");
    await moveTo("Japan");
    await moveTo("Switzerland");
    expect(currency()).toHaveTextContent("EUR");
    expect(language()).toHaveTextContent("Italiano");
  });

  it("says what follows the country, also when it can't be set here", async () => {
    render(<Picker fields={["country"]} />);
    await userEvent.click(screen.getByRole("button", { name: "Deliver to: Switzerland" }));
    await moveTo("Japan");
    expect(note()).toBe("Language is now Japanese. Currency is now Japanese Yen.");
  });

  it.each(["Germany", "Deutschland", "DE"])("finds a country by %s", async (typed) => {
    render(<Picker />);
    await open();
    await moveTo(typed);
    expect(country()).toHaveValue("Germany");
  });

  it("reports once, on saving, and forgets what wasn't saved", async () => {
    const onValueChange = vi.fn();
    render(<Picker onValueChange={onValueChange} />);
    await open();
    await moveTo("Germany");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onValueChange).not.toHaveBeenCalled();
    await open();
    expect(country()).toHaveValue("Switzerland");
    await moveTo("United Kingdom");
    await userEvent.click(save());
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith({
      country: "GB",
      language: "en",
      currency: "GBP",
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger()).toHaveAccessibleName("Region: United Kingdom, English, British Pound");
    expect(trigger()).toHaveFocus();
  });

  it("closes without a report when nothing was changed", async () => {
    const onValueChange = vi.fn();
    render(<Picker onValueChange={onValueChange} />);
    await open();
    await userEvent.click(save());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("waits for the server, and stays open with a word when it says no", async () => {
    let answer: { yes: () => void; no: (why: Error) => void } | undefined;
    const caught = vi.fn();
    process.on("unhandledRejection", caught);
    render(
      <Picker
        onValueChange={() =>
          new Promise<void>((yes, no) => {
            answer = { yes, no };
          })
        }
      />,
    );
    await open();
    await moveTo("Germany");
    await userEvent.click(save());
    expect(screen.getByRole("button", { name: /Save|Loading/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await act(async () => answer?.no(new Error("offline")));
    expect(screen.getByRole("alert")).toHaveTextContent("That wasn't saved. Try again.");
    expect(country()).toHaveValue("Germany");
    await userEvent.click(save());
    expect(screen.queryByRole("alert")).toBeNull();
    await act(async () => answer?.yes());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger()).toHaveAccessibleName("Region: Germany, English, Euro");
    // It reaches your error log all the same.
    expect(caught).toHaveBeenCalledTimes(1);
    process.off("unhandledRejection", caught);
  });

  it("stays open and as it is while it saves, or nobody would see it fail", async () => {
    let refuse = (_: Error) => {};
    const onValueChange = vi.fn(
      () =>
        new Promise<void>((_, no) => {
          refuse = no;
        }),
    );
    const caught = vi.fn();
    process.on("unhandledRejection", caught);
    render(<Picker onValueChange={onValueChange} />);
    await open();
    await moveTo("Germany");
    await userEvent.click(save());
    expect(country()).toBeDisabled();
    expect(language()).toBeDisabled();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(document.body);
    expect(screen.getByRole("dialog", { name: "Region" })).toBeVisible();
    await act(async () => refuse(new Error("offline")));
    expect(screen.getByRole("alert")).toHaveTextContent("That wasn't saved. Try again.");
    expect(country()).toBeEnabled();
    expect(country()).toHaveValue("Germany");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    // Once it is over, it closes as ever.
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger()).toHaveAccessibleName("Region: Switzerland, English, Swiss Franc");
    process.off("unhandledRejection", caught);
  });

  it("writes each language in itself, with its lang", async () => {
    render(<Picker />);
    await open();
    await userEvent.click(language());
    const names = (await screen.findAllByRole("option")).map((one) => {
      const name = one.querySelector("[lang]");
      return [name?.getAttribute("lang"), name?.textContent];
    });
    expect(names).toEqual([
      ["de", "Deutsch"],
      ["fr", "Français"],
      ["it", "Italiano"],
      ["en", "English"],
    ]);
  });

  it("leaves out what has one answer everywhere", async () => {
    render(
      <Picker
        regions={[
          { country: "DE", languages: ["de"], currencies: ["EUR"] },
          { country: "AT", languages: ["de"], currencies: ["EUR"] },
        ]}
        defaultValue={undefined}
      />,
    );
    await open();
    expect(country()).toBeVisible();
    expect(screen.queryByText("Language")).toBeNull();
    expect(screen.queryByText("Currency")).toBeNull();
  });

  it("offers everything to somebody in a country you don't deliver to", async () => {
    render(<Picker defaultValue={{ country: "BR", language: "pt-BR", currency: "BRL" }} />);
    expect(trigger()).toHaveAccessibleName(
      /^Region: Brazil, Brazilian Portuguese, Brazilian Real$/,
    );
    await open();
    await userEvent.click(currency());
    expect(await screen.findAllByRole("option")).toHaveLength(4);
  });

  it("takes a controlled value, and follows it while it is open", async () => {
    render(<Held />);
    expect(country()).toHaveValue("Switzerland");
    await userEvent.click(screen.getByRole("button", { name: "Move" }));
    expect(country()).toHaveValue("Germany");
  });
});

describe("in the page", () => {
  it("says that something isn't saved yet, and stays", async () => {
    const onValueChange = vi.fn();
    render(<Picker variant="inline" onValueChange={onValueChange} />);
    const group = screen.getByRole("group", { name: "Region" });
    expect(screen.queryByText("Not saved yet")).toBeNull();
    await moveTo("Germany");
    expect(within(group).getByText("Not saved yet")).toBeVisible();
    await userEvent.click(save());
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText("Not saved yet")).toBeNull());
    expect(country()).toHaveValue("Germany");
  });
});

describe("one field alone", () => {
  it("is a list that applies at once", async () => {
    const onValueChange = vi.fn();
    render(<Picker fields={["currency"]} onValueChange={onValueChange} />);
    const button = screen.getByRole("button", { name: "Currency: Swiss Franc" });
    await userEvent.click(button);
    const list = await screen.findByRole("listbox", { name: "Currency" });
    expect(within(list).getAllByRole("option")).toHaveLength(4);
    expect(within(list).getByRole("option", { selected: true })).toHaveTextContent("CHF");
    await userEvent.click(within(list).getByRole("option", { name: /Euro/ }));
    expect(onValueChange.mock.calls).toEqual([[{ ...swiss, currency: "EUR" }]]);
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(screen.getByRole("button", { name: "Currency: Euro" })).toHaveFocus();
  });
});

describe("one field alone, on a slow line", () => {
  it("takes no second one while the first is saved, and goes back when that fails", async () => {
    let refuse = (_: Error) => {};
    const onValueChange = vi.fn(
      () =>
        new Promise<void>((_, no) => {
          refuse = no;
        }),
    );
    const caught = vi.fn();
    process.on("unhandledRejection", caught);
    render(<Picker fields={["currency"]} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Currency: Swiss Franc" }));
    const option = (name: RegExp) => screen.getByRole("option", { name });
    await screen.findByRole("listbox");
    await userEvent.click(option(/Euro/));
    expect(option(/Euro/)).toHaveAttribute("aria-selected", "true");
    await userEvent.click(option(/Yen/));
    expect(option(/Euro/)).toHaveAttribute("aria-selected", "true");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await act(async () => refuse(new Error("offline")));
    expect(screen.getByRole("alert")).toHaveTextContent("That wasn't saved. Try again.");
    expect(option(/Franc/)).toHaveAttribute("aria-selected", "true");
    process.off("unhandledRejection", caught);
  });
});

describe("with a shop for each region", () => {
  const shops = regions.map((one) => ({ ...one, href: `/${one.country.toLowerCase()}/` }));

  it("lists real links, and marks the one that is set", async () => {
    const onValueChange = vi.fn();
    render(
      <Picker
        regions={shops}
        first={["GB"]}
        defaultValue={{ country: "DE", language: "de", currency: "EUR" }}
        onValueChange={onValueChange}
      />,
    );
    await open();
    const links = screen.getAllByRole("link");
    expect(links.map((one) => one.getAttribute("href"))).toEqual(["/gb/", "/de/", "/jp/", "/ch/"]);
    expect(links[1]).toHaveAttribute("aria-current", "true");
    expect(links[1]).toHaveAttribute("hreflang", "de");
    expect(links[1]).toHaveAccessibleName("Germany Deutsch, English EUR");
    expect(screen.queryByRole("searchbox")).toBeNull();

    const stay = (event: Event) => event.preventDefault();
    document.addEventListener("click", stay);
    // In a new tab this page stays as it is.
    const user = userEvent.setup();
    await user.keyboard("{Control>}");
    await user.click(links[0] as HTMLElement);
    await user.keyboard("{/Control}");
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(links[3] as HTMLElement);
    document.removeEventListener("click", stay);
    expect(onValueChange).toHaveBeenLastCalledWith({
      country: "CH",
      language: "de",
      currency: "CHF",
    });
  });

  it("marks the shop somebody is in, whichever of its languages they read, and leaves them that", async () => {
    const onValueChange = vi.fn();
    const inFrench = { country: "CH", language: "fr", currency: "EUR" };
    const more = [...shops, { ...regions[1], languages: ["fr"], href: "/ch-fr/" }];
    const { unmount } = render(
      <Picker
        variant="inline"
        regions={shops}
        defaultValue={inFrench}
        onValueChange={onValueChange}
      />,
    );
    const marked = () =>
      screen
        .getAllByRole("link")
        .filter((one) => one.hasAttribute("aria-current"))
        .map((one) => one.getAttribute("href"));
    expect(marked()).toEqual(["/ch/"]);
    const stay = (event: Event) => event.preventDefault();
    document.addEventListener("click", stay);
    await userEvent.click(screen.getByRole("link", { name: /Switzerland/ }));
    document.removeEventListener("click", stay);
    expect(onValueChange).toHaveBeenLastCalledWith(inFrench);
    unmount();
    // Of two that would do, it is the one in this language.
    render(
      <Picker
        variant="inline"
        regions={more as RegionPickerRegion[]}
        defaultValue={{ ...inFrench, currency: "CHF" }}
      />,
    );
    expect(marked()).toEqual(["/ch-fr/"]);
  });

  it("has a search over many, and no address that runs a script", async () => {
    const many = ["DE", "CH", "GB", "JP", "FR", "ES", "IT", "PT", "SE", "NO", "FI", "DK", "PL"].map(
      (code) => ({ country: code, languages: ["en"], currencies: ["EUR"], href: `/${code}` }),
    );
    const { unmount } = render(<Picker regions={many} variant="inline" />);
    await userEvent.type(screen.getByRole("searchbox", { name: "Find a country" }), "Deutsch");
    expect(screen.getAllByRole("link").map((one) => one.getAttribute("href"))).toEqual(["/DE"]);
    await userEvent.type(screen.getByRole("searchbox"), "xyz");
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getAllByText("No country found")[0]).toBeVisible();
    unmount();
    const bad = "java" + "script:alert(1)";
    const { container } = render(
      <Picker variant="inline" regions={[{ ...regions[0], href: bad } as RegionPickerRegion]} />,
    );
    expect(container.querySelector("a")).not.toHaveAttribute("href");
  });
});

describe("the notice", () => {
  const suggested = { country: "DE", language: "en", currency: "EUR" };

  it("changes nothing by itself, and goes with a yes", async () => {
    const onAccept = vi.fn();
    const onDismiss = vi.fn();
    render(<RegionPickerNotice {...{ suggested, onAccept, onDismiss }} locale="en" />);
    const notice = screen.getByRole("region", { name: "Suggested region" });
    expect(notice).toHaveTextContent("Suggested for you: Germany, English, Euro");
    expect(document.body).toHaveFocus();
    expect(onAccept).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Switch to Germany" }));
    expect(onAccept.mock.calls).toEqual([[suggested]]);
    expect(onDismiss).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("region")).toBeNull());
  });

  it("goes with a no, and can lead to an address", async () => {
    const onDismiss = vi.fn();
    render(<RegionPickerNotice {...{ suggested, onDismiss }} href="/de/" locale="en" />);
    expect(screen.getByRole("link", { name: "Switch to Germany" })).toHaveAttribute("href", "/de/");
    await userEvent.click(screen.getByRole("button", { name: "Stay here" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("region")).toBeNull());
  });

  it("shows nothing without a guess", () => {
    const { container } = render(<RegionPickerNotice suggested={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("everywhere", () => {
  it("has no violations, closed, open and in the page", async () => {
    const { container, unmount } = render(<Picker />);
    await expectNoA11yViolations(container);
    await expectNoA11yViolations(await open());
    unmount();
    const { container: page } = render(<Picker variant="inline" />);
    await expectNoA11yViolations(page);
  });

  it("is in the server's HTML and wakes without a word", async () => {
    const both = (
      <>
        <Picker />
        <Picker variant="inline" />
      </>
    );
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(both);
    expect(host).toHaveTextContent("Region: Switzerland, English, Swiss Franc");
    const said = vi.spyOn(console, "error");
    const root = await act(async () => hydrateRoot(host, both));
    expect(said).not.toHaveBeenCalled();
    act(() => root.unmount());
    host.remove();
  });

  it("says which part stands outside", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<RegionPickerContent />)).toThrow(
      "RegionPickerContent must be inside a RegionPicker.",
    );
  });
});
