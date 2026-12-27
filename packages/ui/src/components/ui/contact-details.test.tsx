import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ContactDetail, ContactDetails, type PlaceFacts } from "./contact-details.js";

const day = [{ start: "08:30", end: "17:30" }];
const place: PlaceFacts = {
  name: "Wexcombe Electrics",
  kind: "service",
  address: {
    lines: ["Unit 6, Tannery Yard", "14 Mill Lane"],
    city: "Leeds",
    postcode: "LS1 4AB",
    country: "GB",
  },
  area: ["Leeds", "Bradford", "Wakefield"],
  latitude: 53.79,
  longitude: -1.54,
  phone: "0113 496 0123",
  emergencyPhone: "+44 113 496 0199",
  email: "hello@wexcombe-electrics.example",
  hours: {
    timeZone: "Europe/London",
    week: { 0: day, 1: day, 2: day, 3: day, 4: day, 5: day, 6: day },
  },
  url: "https://wexcombe-electrics.example/",
};

const slots = (container: Element, name: string) =>
  Array.from(container.querySelectorAll<HTMLElement>(`[data-slot=${name}]`));
const terms = (container: Element) =>
  slots(container, "contact-detail-term").map((term) => term.textContent);
const detail = (container: Element, term: string) => {
  const found = slots(container, "contact-detail").find(
    (each) => each.querySelector("dt")?.textContent === term,
  );
  if (!found) throw new Error(`There is no ${term}`);
  return found;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ContactDetails", () => {
  it("lists what the record says, each with its word, as a real list of terms", async () => {
    const { container } = render(<ContactDetails place={place} />);
    expect(container.firstElementChild?.tagName).toBe("DL");
    expect(terms(container)).toEqual([
      "Phone",
      "In an emergency",
      "Email",
      "Address",
      "Where we work",
      "Opening hours",
    ]);
    expect(detail(container, "Where we work").textContent).toContain(
      "Leeds, Bradford, and Wakefield",
    );
    for (const icon of slots(container, "contact-detail-icon"))
      expect(icon.getAttribute("aria-hidden")).toBe("true");
    await expectNoA11yViolations(container);
  });

  it("shows a number as people write it, and calls it with the code of its country", () => {
    render(<ContactDetails place={place} show={["phone", "emergency"]} />);
    const phone = screen.getByRole("link", { name: "Call 0113 496 0123" });
    expect(phone.getAttribute("href")).toBe("tel:+441134960123");
    expect(phone.textContent).toBe("0113 496 0123");
    const urgent = screen.getByRole("link", { name: "Call +44 113 496 0199" });
    expect(urgent.getAttribute("href")).toBe("tel:+441134960199");
  });

  it.each([
    ["(0113) 496-0123 ext. 12", "gb", "tel:+441134960123;ext=12"],
    ["0044 113 496 0123", "DE", "tel:+441134960123"],
    ["112", "GB", "tel:112"],
    ["555 010 0199", "US", "tel:+15550100199"],
    // No such country, so the number stays as it is.
    ["0113 496 0123", "UK", "tel:01134960123"],
  ])("calls %s in %s by %s", (phone, country, href) => {
    const address = { lines: ["1 Mill Lane"], city: "Leeds", country };
    render(<ContactDetails place={{ ...place, phone, address }} show={["phone"]} />);
    expect(screen.getByRole("link").getAttribute("href")).toBe(href);
  });

  it("writes the address as its country does, a line each, and copies it with its lines", async () => {
    const user = userEvent.setup();
    const { container } = render(<ContactDetails place={place} show={["address"]} from="GB" />);
    const written = ["Unit 6, Tannery Yard", "14 Mill Lane", "Leeds", "LS1 4AB"];
    const address = container.querySelector("address");
    expect(slots(container, "contact-detail-line").map((line) => line.textContent?.trim())).toEqual(
      written,
    );
    // Read as one text the lines stay apart.
    expect(address?.textContent?.trim()).toBe(written.join(" "));
    await user.click(screen.getByRole("button", { name: "Copy address" }));
    expect(await navigator.clipboard.readText()).toBe(written.join("\n"));
  });

  it("names the country unless its visitors are in it, in the language that is asked for", () => {
    const lastLine = (container: Element) =>
      slots(container, "contact-detail-line").at(-1)?.textContent?.trim();
    const { container, rerender } = render(<ContactDetails place={place} />);
    expect(lastLine(container)).toBe("United Kingdom");
    rerender(<ContactDetails place={place} locale="de-DE" />);
    expect(lastLine(container)).toBe("Vereinigtes Königreich");
    const address = { lines: ["Torstraße 9"], city: "Berlin", postcode: "10119", country: "DE" };
    rerender(<ContactDetails place={{ ...place, address }} from="DE" />);
    expect(lastLine(container)).toBe("10119 Berlin");
  });

  it("shows the way by the coordinates, by a map of your choice, or not at all", () => {
    const { rerender } = render(<ContactDetails place={place} show={["address"]} />);
    const way = screen.getByRole("link", { name: "Get directions: Unit 6, Tannery Yard" });
    expect(way.getAttribute("href")).toContain("destination=53.79%2C-1.54");
    expect(way.textContent).toContain("Get directions");
    rerender(<ContactDetails place={place} show={["address"]} directionsHref="/way" />);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/way");
    rerender(<ContactDetails place={place} show={["address"]} directionsHref={false} />);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("leaves no row for what isn't known", () => {
    const { container, rerender } = render(
      <ContactDetails place={{ name: "Kelpworth", kind: "shop", url: "/", phone: "112" }} />,
    );
    expect(terms(container)).toEqual(["Phone"]);
    // A database says null, or a blank text.
    const nothing = { phone: null, email: " ", address: null, hours: null, area: [] } as unknown;
    rerender(<ContactDetails place={{ ...place, ...(nothing as PlaceFacts) }} />);
    expect(terms(container)).toEqual(["In an emergency"]);
    rerender(<ContactDetails />);
    expect(slots(container, "contact-detail")).toEqual([]);
  });

  it("shows the facts that are asked for, in their order, each once, with a line below", () => {
    const { container } = render(
      <ContactDetails
        place={place}
        show={["email", "phone", "email"]}
        notes={{ email: "We answer within a day" }}
      >
        <ContactDetail kind="chat" href="#chat">
          Write to us here
        </ContactDetail>
      </ContactDetails>,
    );
    expect(terms(container)).toEqual(["Email", "Phone", "Chat"]);
    expect(detail(container, "Email").textContent).toContain("We answer within a day");
    expect(slots(container, "contact-detail-note")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Write to us here" }).getAttribute("href")).toBe(
      "#chat",
    );
  });

  it("takes other words, and has no button to copy without `copy`", () => {
    const { container } = render(
      <ContactDetails
        place={place}
        show={["phone", "address"]}
        copy={false}
        labels={{ phone: "Telefon", call: (phone) => `${phone} anrufen`, directions: "Route" }}
      />,
    );
    expect(terms(container)).toEqual(["Telefon", "Address"]);
    expect(screen.getByRole("link", { name: "0113 496 0123 anrufen" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Route: Unit 6, Tannery Yard" })).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("doesn't say in the server's HTML whether it is open, and does so once it knows the time", async () => {
    vi.spyOn(console, "error");
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-23T12:00:00Z"));
    const tree = <ContactDetails place={place} show={["hours"]} locale="en-GB" />;
    const html = renderToString(tree);
    expect(html).toContain("Every day");
    expect(html).not.toMatch(/\b(open|opens|closed|closes)\b/i);
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = html;
    const root = await act(async () => hydrateRoot(container, tree));
    expect(container.textContent).toContain("Open, closes at 17:30");
    expect(console.error).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
  });

  it("gives two places nothing in common that has to be unique", () => {
    const html = renderToString(
      <>
        <ContactDetails place={place} />
        <ContactDetails place={place} />
      </>,
    );
    const ids = Array.from(html.matchAll(/ id="([^"]+)"/g), ([, id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("passes on what a list takes", () => {
    const ref = createRef<HTMLElement>();
    render(
      <ContactDetails ref={ref} place={place} layout="grid" size="sm" className="mt-4" lang="en" />,
    );
    expect(ref.current?.tagName).toBe("DL");
    expect(ref.current?.dataset).toMatchObject({
      slot: "contact-details",
      layout: "grid",
      size: "sm",
    });
    expect(ref.current?.classList.contains("mt-4")).toBe(true);
    expect(ref.current?.lang).toBe("en");
  });
});

describe("ContactDetail", () => {
  it("makes a link of a number and of an address that are text", () => {
    render(
      <ContactDetails>
        <ContactDetail kind="phone">+44 113 {"496 0123"}</ContactDetail>
        <ContactDetail kind="email" term="Press">
          press+uk@kelpworth.example
        </ContactDetail>
      </ContactDetails>,
    );
    const call = screen.getByRole("link", { name: "Call +44 113 496 0123" });
    expect(call.getAttribute("href")).toBe("tel:+441134960123");
    const write = screen.getByRole("link", { name: "press+uk@kelpworth.example" });
    expect(write.getAttribute("href")).toBe("mailto:press+uk@kelpworth.example");
    expect(write.textContent).toBe("press+uk@kelpworth.example");
  });

  it("encodes what would end the address in a mail link", () => {
    render(<ContactDetail kind="email">{"r&d?=50%@kelpworth.example"}</ContactDetail>);
    expect(screen.getByRole("link").getAttribute("href")).toBe(
      "mailto:r%26d%3F=50%25@kelpworth.example",
    );
  });

  it("copies the email, the text you give, or nothing", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ContactDetail kind="email">hello@kelpworth.example</ContactDetail>,
    );
    await user.click(screen.getByRole("button", { name: "Copy email address" }));
    expect(await navigator.clipboard.readText()).toBe("hello@kelpworth.example");
    rerender(
      <ContactDetail kind="phone" copy="+441134960123">
        0113 496 0123
      </ContactDetail>,
    );
    await user.click(screen.getByRole("button", { name: "Copy phone number" }));
    expect(await navigator.clipboard.readText()).toBe("+441134960123");
    rerender(
      <ContactDetail kind="email" copy={false}>
        hello@kelpworth.example
      </ContactDetail>,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows a number that can't be called as text, and says so once while you build", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<ContactDetail kind="phone">0800 FLOWERS</ContactDetail>);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("0800 FLOWERS")).toBeTruthy();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("0800 FLOWERS");
    rerender(
      <ContactDetail kind="phone" href="tel:08003569377">
        0800 FLOWERS
      </ContactDetail>,
    );
    const link = screen.getByRole("link", { name: "Call 0800 FLOWERS" });
    expect(link.getAttribute("href")).toBe("tel:08003569377");
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("keeps the line breaks of an address, and offers the way there with `href`", () => {
    const { container } = render(
      <ContactDetail kind="address" href="/way" label="So kommen Sie her">
        {"Torstraße 9\n  10119 Berlin\n"}
      </ContactDetail>,
    );
    expect(slots(container, "contact-detail-line").map((line) => line.textContent?.trim())).toEqual(
      ["Torstraße 9", "10119 Berlin"],
    );
    expect(screen.getByRole("link", { name: "So kommen Sie her: Torstraße 9" })).toBeTruthy();
  });

  it("takes elements of yours as they are, with your word and your icon", () => {
    const { container } = render(
      <ContactDetail term="Languages" icon={<svg data-testid="own" />} note="Ask for Rūta">
        <em>English and Lithuanian</em>
      </ContactDetail>,
    );
    const only = detail(container, "Languages");
    expect(within(only).getByTestId("own")).toBeTruthy();
    expect(only.querySelector("dd em")?.textContent).toBe("English and Lithuanian");
    expect(only.dataset.kind).toBe("other");
    expect(within(only).queryByRole("button")).toBeNull();
  });

  it.each([undefined, null, false, "", "  "])("draws nothing for %j", (children) => {
    const { container } = render(<ContactDetail kind="phone">{children}</ContactDetail>);
    expect(container.innerHTML).toBe("");
  });
});
