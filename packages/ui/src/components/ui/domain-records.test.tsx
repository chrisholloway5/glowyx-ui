import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type DomainRecord, DomainRecords, type DomainRecordsProps } from "./domain-records.js";

const verify: DomainRecord = {
  id: "verify",
  type: "TXT",
  name: "_verify",
  value: "glowyx-verify=8f2c 91aa",
  status: "missing",
};
const web: DomainRecord = {
  id: "web",
  type: "CNAME",
  name: "www.example.com",
  value: "sites.example.net",
  status: "missing",
};
const mail: DomainRecord = {
  id: "mail",
  type: "MX",
  name: "@",
  value: "mail.example.net",
  priority: 10,
  status: "found",
};
const records = [verify, web, mail];

function Records(props: Partial<DomainRecordsProps>) {
  return <DomainRecords locale="en-US" domain="example.com" records={records} {...props} />;
}

const row = (id: string) => document.querySelector(`[data-record="${id}"]`) as HTMLElement;
const part = (id: string, name: string) =>
  row(id).querySelector(`[data-slot=domain-records-${name}]`) as HTMLElement;
const slot = (name: string) => document.querySelector(`[data-slot=domain-records-${name}]`);
const check = () => screen.getByRole("button", { name: "Check now" });
const said = () =>
  Array.from(document.querySelectorAll("[data-slot=domain-records] > [data-slot=announcer]"))
    .map((region) => region.textContent)
    .join("");
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function hidden(is: boolean) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => (is ? "hidden" : "visible"),
  });
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
}

/** A check whose answer the test gives. */
function held() {
  const answers: { ok: () => Promise<void>; no: () => Promise<void> }[] = [];
  const onCheck = vi.fn(
    () =>
      new Promise<void>((resolve, reject) => {
        answers.push({
          ok: () => act(async () => resolve()),
          no: () => act(async () => reject(new Error("down"))),
        });
      }),
  );
  return { onCheck, answers };
}

afterEach(() => vi.useRealTimers());

describe("DomainRecords", () => {
  it("writes kind, name, value and state of each entry, with short names", () => {
    render(<Records />);
    expect(screen.getByRole("table")).toBeVisible();
    expect(part("verify", "name")).toHaveTextContent(/^_verify$/);
    expect(part("web", "name")).toHaveTextContent(/^www$/);
    expect(part("mail", "name")).toHaveTextContent(/^@$/);
    expect(part("mail", "priority")).toHaveTextContent("Priority 10");
    expect(part("verify", "status")).toHaveTextContent("Not found yet");
    expect(part("mail", "status")).toHaveTextContent("Found");
  });

  it("writes whole names on the switch, and again after the app says so", () => {
    const view = render(<Records />);
    fireEvent.click(screen.getByRole("switch", { name: "Short names" }));
    expect(part("verify", "name")).toHaveTextContent("_verify.example.com");
    expect(part("web", "name")).toHaveTextContent(/^www\.example\.com$/);
    expect(part("mail", "name")).toHaveTextContent(/^example\.com$/);
    view.rerender(<Records shortNames={false} />);
    view.rerender(<Records shortNames />);
    expect(part("verify", "name")).toHaveTextContent(/^_verify$/);
  });

  it("copies exactly the value and the name", async () => {
    const writeText = vi.fn(async (_: string) => {});
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    render(<Records />);
    await act(async () =>
      screen.getByRole("button", { name: "Copy the value of the TXT entry" }).click(),
    );
    expect(writeText).toHaveBeenLastCalledWith("glowyx-verify=8f2c 91aa");
    await act(async () =>
      screen.getByRole("button", { name: "Copy the name of the CNAME entry" }).click(),
    );
    expect(writeText).toHaveBeenLastCalledWith("www");
  });

  it("tells two entries of a kind apart by their names", () => {
    const second = { ...verify, id: "dmarc", name: "_dmarc" };
    render(<Records records={[verify, second]} />);
    expect(screen.getByRole("button", { name: "Copy the value of the TXT entry _dmarc" })).toBe(
      part("dmarc", "value").parentElement?.querySelector("button"),
    );
  });

  it("names the quotes, the missing dot and the doubled domain", () => {
    const view = render(
      <Records records={[{ ...verify, status: "wrong", found: [`"${verify.value}"`] }]} />,
    );
    expect(part("verify", "hint")).toHaveTextContent("saved with quotes around it");
    expect(part("verify", "found")).toHaveTextContent(`"${verify.value}"`);
    view.rerender(
      <Records records={[{ ...web, status: "wrong", found: ["sites.example.net.example.com"] }]} />,
    );
    expect(part("web", "hint")).toHaveTextContent("Put a dot after the last letter");
    view.rerender(
      <Records records={[{ ...verify, foundAt: "_verify.example.com.example.com" }]} />,
    );
    expect(part("verify", "hint")).toHaveTextContent(
      "The domain stands twice in the name. Enter only _verify.",
    );
    view.rerender(
      <Records records={[{ ...verify, status: "wrong", found: [`'${verify.value}'`] }]} />,
    );
    expect(part("verify", "hint")).toHaveTextContent("saved with quotes around it");
    view.rerender(<Records records={[{ ...verify, foundAt: "_verify.example.org" }]} />);
    expect(part("verify", "hint")).toBeNull();
    view.rerender(<Records records={[{ ...verify, status: "wrong", found: ["other"] }]} />);
    expect(part("verify", "hint")).toBeNull();
    view.rerender(
      <Records records={[{ ...verify, status: "found", found: [`'${verify.value}'`] }]} />,
    );
    expect(part("verify", "hint")).toBeNull();
  });

  it("says that all entries are found, the optional ones aside, or that it takes a while", () => {
    const view = render(<Records />);
    expect(slot("summary")).toHaveTextContent("This can take up to 48 hours");
    view.rerender(<Records records={[mail, { ...verify, optional: true }]} />);
    expect(slot("summary")).toHaveTextContent("All entries are found");
    expect(part("verify", "optional")).toHaveTextContent("Optional");
    view.rerender(<Records records={[{ ...verify, status: "checking" }]} />);
    expect(slot("summary")).toBeNull();
    view.rerender(<Records records={[]} />);
    expect(slot("summary")).toBeNull();
  });

  it("says once that an entry was found, not that it is being checked", async () => {
    vi.useFakeTimers();
    const view = render(<Records />);
    const next = async (status: DomainRecord["status"]) => {
      view.rerender(<Records records={[{ ...verify, status }, web, mail]} />);
      await pass(600);
    };
    await pass(600);
    expect(said()).toBe("");
    await next("checking");
    await next("missing");
    expect(said()).toBe("");
    await next("checking");
    await next("found");
    expect(said()).toBe("TXT entry found");
    await pass(6000);
    await next("found");
    expect(said()).toBe("");
    view.rerender(<Records records={[{ ...verify, status: "wrong" }, web, mail]} />);
    await next("wrong");
    expect(said()).toBe("TXT entry has another value");
    await pass(6000);
    view.rerender(<Records domain="example.org" records={[{ ...verify, status: "found" }]} />);
    await pass(600);
    expect(said()).toBe("");
  });

  it("doesn't double a name that is the domain itself", () => {
    render(<Records records={[{ ...mail, name: "example.com." }]} />);
    expect(part("mail", "name")).toHaveTextContent(/^@$/);
  });

  it("doesn't start its own check while a pressed one runs", async () => {
    vi.useFakeTimers();
    const { onCheck } = held();
    render(<Records onCheck={onCheck} />);
    fireEvent.click(check());
    await pass(60_000);
    expect(onCheck).toHaveBeenCalledTimes(1);
  });

  it("hides the headings that stand before cells from screen readers, which have the table's", () => {
    render(<Records />);
    for (const heading of document.querySelectorAll("[data-slot=domain-records-heading]")) {
      expect(heading).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("looks again more and more slowly, and rests while the page is hidden", async () => {
    vi.useFakeTimers();
    const onCheck = vi.fn();
    render(<Records onCheck={onCheck} />);
    await pass(15_000);
    expect(onCheck).toHaveBeenCalledTimes(1);
    await pass(29_000);
    expect(onCheck).toHaveBeenCalledTimes(1);
    await pass(1000);
    expect(onCheck).toHaveBeenCalledTimes(2);
    hidden(true);
    await pass(600_000);
    expect(onCheck).toHaveBeenCalledTimes(2);
    hidden(false);
    await pass(1);
    expect(onCheck).toHaveBeenCalledTimes(3);
  });

  it("stops looking when all is found, or when it shouldn't", async () => {
    vi.useFakeTimers();
    const onCheck = vi.fn();
    const view = render(<Records onCheck={onCheck} checkAgain={false} />);
    await pass(60_000);
    view.rerender(<Records onCheck={onCheck} records={[mail, { ...web, optional: true }]} />);
    await pass(60_000);
    expect(onCheck).not.toHaveBeenCalled();
  });

  it("checks on a press, once while one check runs", async () => {
    const { onCheck, answers } = held();
    render(<Records onCheck={onCheck} />);
    fireEvent.click(check());
    fireEvent.click(check());
    expect(onCheck).toHaveBeenCalledTimes(1);
    expect(check()).toHaveAttribute("aria-busy", "true");
    await answers[0]?.ok();
    expect(check()).not.toHaveAttribute("aria-busy");
  });

  it("says that a check failed, also one that throws at once, until the next", async () => {
    const onCheck = vi.fn((): void => {
      throw new Error("down");
    });
    const view = render(<Records onCheck={onCheck} />);
    await act(async () => check().click());
    expect(slot("problem")).toHaveTextContent("The entries couldn't be checked. Try again.");
    expect(screen.getByRole("alert")).toBe(slot("problem"));
    view.rerender(<Records onCheck={async () => {}} />);
    await act(async () => check().click());
    expect(slot("problem")).toBeNull();
  });

  it("doesn't show the late refusal of another domain", async () => {
    const { onCheck, answers } = held();
    const view = render(<Records onCheck={onCheck} />);
    fireEvent.click(check());
    view.rerender(<Records domain="example.org" onCheck={onCheck} />);
    expect(check()).not.toHaveAttribute("aria-busy");
    fireEvent.click(check());
    await answers[0]?.no();
    expect(slot("problem")).toBeNull();
    expect(check()).toHaveAttribute("aria-busy", "true");
  });

  it("has no button without onCheck, and says when it last looked", () => {
    const before = new Date(Date.now() - 5 * 60_000);
    render(<Records checkedAt={before} />);
    expect(screen.queryByRole("button", { name: "Check now" })).toBeNull();
    expect(slot("checked")).toHaveTextContent("Last checked 5 minutes ago");
  });

  it("hands the focus on when an entry goes, or the button does", () => {
    const onCheck = vi.fn();
    const view = render(<Records onCheck={onCheck} />);
    const copy = () => part("web", "value").parentElement?.querySelector("button") as HTMLElement;
    act(() => copy().focus());
    view.rerender(<Records onCheck={onCheck} records={[verify, mail]} />);
    expect(check()).toHaveFocus();
    view.rerender(<Records records={[verify, mail]} />);
    expect(document.querySelector("[data-slot=domain-records]")).toHaveFocus();
  });

  it("keeps the focus on a copy button while the states change", () => {
    const view = render(<Records />);
    const button = screen.getByRole("button", { name: "Copy the value of the TXT entry" });
    act(() => button.focus());
    view.rerender(<Records records={[mail, { ...verify, status: "found" }]} />);
    expect(button).toHaveFocus();
  });

  it("writes names and values left to right, and nothing for what an entry doesn't have", () => {
    render(<Records records={[{ ...verify, status: "wrong", found: ["x"] }]} />);
    for (const name of ["name", "value", "other"]) {
      expect(part("verify", name)).toHaveAttribute("dir", "ltr");
    }
    expect(part("verify", "priority")).toBeNull();
    expect(part("verify", "optional")).toBeNull();
    expect(slot("summary")).toHaveTextContent("48 hours");
  });

  it("names the table's parts, which a browser may forget when the cells stand apart", () => {
    render(<Records records={[mail]} />);
    expect(row("mail")).toHaveAttribute("role", "row");
    expect(row("mail").querySelectorAll("[role=cell]")).toHaveLength(3);
    expect(document.querySelectorAll("th[role=columnheader]")).toHaveLength(4);
    expect(screen.getByRole("table")).toHaveAttribute("role", "table");
    expect(screen.getByRole("rowheader", { name: /MX/ })).toHaveAttribute("role", "rowheader");
  });

  it("takes the words of another language", () => {
    render(<Records labels={{ found: "Gefunden" }} />);
    expect(part("mail", "status")).toHaveTextContent("Gefunden");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <DomainRecords
        domain="example.com"
        records={records}
        ref={ref}
        className="opacity-50"
        size="sm"
      />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
    expect(container.firstElementChild).toHaveAttribute("data-size", "sm");
  });

  it("renders on a server", () => {
    expect(renderToString(<Records />)).toContain("glowyx-verify");
  });

  it("has no axe violations", async () => {
    render(<Records onCheck={() => {}} />);
    await expectNoA11yViolations(document.body);
  });
});
