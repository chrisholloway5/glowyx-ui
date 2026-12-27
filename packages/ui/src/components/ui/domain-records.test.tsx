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
    expect(slot("summary")).toHaveTextContent("All entries that are needed are found.");
    view.rerender(<Records records={[mail, { ...verify, optional: true, status: "found" }]} />);
    expect(slot("summary")).toHaveTextContent("All entries are found.");
    view.rerender(<Records records={[mail, { ...verify, optional: true }]} />);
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

  it("shows nothing of its own check, on the button neither", async () => {
    vi.useFakeTimers();
    const { onCheck, answers } = held();
    render(<Records onCheck={onCheck} />);
    const before = check().outerHTML;
    await pass(15_600);
    expect(onCheck).toHaveBeenCalledTimes(1);
    expect(check().outerHTML).toBe(before);
    await answers[0]?.ok();
    await pass(600);
    expect(check().outerHTML).toBe(before);
    expect(said()).toBe("");
  });

  it("makes its own check a pressed one when somebody presses while it runs", async () => {
    vi.useFakeTimers();
    const { onCheck, answers } = held();
    render(<Records onCheck={onCheck} />);
    await pass(15_000);
    fireEvent.click(check());
    fireEvent.click(check());
    expect(check()).toHaveAttribute("aria-busy", "true");
    await pass(600);
    expect(said()).toBe("Checking");
    expect(onCheck).toHaveBeenCalledTimes(1);
    await answers[0]?.ok();
    expect(check()).not.toHaveAttribute("aria-busy");
    await pass(600);
    expect(said()).toBe("Nothing has changed");
    // And 15 seconds later it looks again, not 30.
    await pass(14_000);
    expect(onCheck).toHaveBeenCalledTimes(1);
    await pass(400);
    expect(onCheck).toHaveBeenCalledTimes(2);
  });

  it("says that a check failed which somebody pressed for while it ran", async () => {
    vi.useFakeTimers();
    const { onCheck, answers } = held();
    render(<Records onCheck={onCheck} />);
    await pass(15_000);
    await answers[0]?.no();
    expect(slot("problem")).not.toBeNull();
    await pass(30_000);
    // Its own try takes the line away only when it went well.
    expect(slot("problem")).not.toBeNull();
    fireEvent.click(check());
    expect(slot("problem")).toBeNull();
    await answers[1]?.no();
    expect(slot("problem")).not.toBeNull();
    expect(check()).not.toHaveAttribute("aria-busy");
  });

  it("begins its rhythm anew after a press before its first check", async () => {
    vi.useFakeTimers();
    const onCheck = vi.fn(async () => {});
    render(<Records onCheck={onCheck} />);
    await pass(14_000);
    await act(async () => check().click());
    await pass(14_000);
    expect(onCheck).toHaveBeenCalledTimes(1);
    await pass(1000);
    expect(onCheck).toHaveBeenCalledTimes(2);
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

  it("begins its rhythm anew with another domain, and after a press", async () => {
    vi.useFakeTimers();
    const onCheck = vi.fn();
    const view = render(<Records onCheck={onCheck} />);
    await pass(15_000);
    await pass(30_000);
    await pass(60_000);
    expect(onCheck).toHaveBeenCalledTimes(3);
    view.rerender(<Records domain="example.org" onCheck={onCheck} />);
    await pass(15_000);
    expect(onCheck).toHaveBeenCalledTimes(4);
    await pass(30_000);
    await pass(60_000);
    expect(onCheck).toHaveBeenCalledTimes(6);
    // Whoever presses has just changed something at the provider.
    await act(async () => check().click());
    await pass(14_000);
    expect(onCheck).toHaveBeenCalledTimes(7);
    await pass(1000);
    expect(onCheck).toHaveBeenCalledTimes(8);
  });

  it("says what came of a press, also when nothing did", async () => {
    vi.useFakeTimers();
    const { onCheck, answers } = held();
    const view = render(<Records onCheck={onCheck} checkAgain={false} />);
    fireEvent.click(check());
    const checking = records.map((record) => ({ ...record, status: "checking" as const }));
    view.rerender(<Records onCheck={onCheck} checkAgain={false} records={checking} />);
    await pass(600);
    expect(said()).toBe("Checking");
    view.rerender(<Records onCheck={onCheck} checkAgain={false} />);
    await answers[0]?.ok();
    await pass(600);
    expect(said()).toBe("Nothing has changed");
    await pass(6000);
    fireEvent.click(check());
    await pass(600);
    view.rerender(
      <Records onCheck={onCheck} checkAgain={false} records={[{ ...verify, status: "found" }]} />,
    );
    await pass(600);
    expect(said()).toBe("TXT entry found");
    await answers[1]?.ok();
    await pass(600);
    expect(said()).toBe("TXT entry found");
  });

  it("says nothing of its own checks when they find nothing, and one failure once", async () => {
    vi.useFakeTimers();
    const onCheck = vi.fn(async () => {});
    const view = render(<Records onCheck={onCheck} />);
    await pass(15_600);
    expect(onCheck).toHaveBeenCalledTimes(1);
    expect(said()).toBe("");
    const failing = vi.fn(() => Promise.reject(new Error("down")));
    view.rerender(<Records onCheck={failing} />);
    await pass(30_000);
    const problem = slot("problem");
    expect(problem).not.toBeNull();
    await pass(60_000);
    expect(failing).toHaveBeenCalledTimes(2);
    // The same line, so that it isn't read out again each time.
    expect(slot("problem")).toBe(problem);
  });

  it("says nothing about a check of the domain before", async () => {
    vi.useFakeTimers();
    const { onCheck, answers } = held();
    const view = render(<Records onCheck={onCheck} checkAgain={false} />);
    fireEvent.click(check());
    view.rerender(<Records domain="example.org" onCheck={onCheck} checkAgain={false} />);
    await answers[0]?.ok();
    await pass(600);
    expect(said()).toBe("");
    view.rerender(<Records onCheck={onCheck} checkAgain={false} />);
    fireEvent.click(check());
    view.rerender(<Records domain="example.org" onCheck={onCheck} checkAgain={false} />);
    await answers[1]?.no();
    view.rerender(<Records onCheck={onCheck} checkAgain={false} />);
    expect(slot("problem")).toBeNull();
  });

  it("no longer says that a check failed once newer facts are there", async () => {
    const onCheck = vi.fn(() => Promise.reject(new Error("down")));
    const view = render(<Records onCheck={onCheck} />);
    await act(async () => check().click());
    expect(slot("problem")).not.toBeNull();
    const all = records.map((record) => ({ ...record, status: "found" as const }));
    view.rerender(<Records onCheck={onCheck} records={all} />);
    expect(slot("summary")).toHaveTextContent("All entries are found");
    expect(slot("problem")).toBeNull();
  });

  it("tells entries of one kind and name apart by their values", () => {
    const first: DomainRecord = {
      id: "a",
      type: "A",
      name: "@",
      value: "192.0.2.1",
      status: "missing",
    };
    render(
      <Records
        records={[
          first,
          { ...first, id: "b", value: "192.0.2.2" },
          { ...first, id: "c", name: "www" },
        ]}
      />,
    );
    const names = screen.getAllByRole("button", { name: /^Copy the value/ });
    expect(names.map((button) => button.getAttribute("aria-label"))).toEqual([
      "Copy the value of the A entry 192.0.2.1",
      "Copy the value of the A entry 192.0.2.2",
      "Copy the value of the A entry www",
    ]);
  });

  it("knows the domain by large letters, by its dot and by no name at all", () => {
    const at = (domain: string, name: string) => {
      const view = render(<Records domain={domain} records={[{ ...verify, name }]} />);
      const short = part("verify", "name").textContent;
      fireEvent.click(screen.getByRole("switch"));
      const whole = part("verify", "name").textContent;
      view.unmount();
      return [short, whole];
    };
    expect(at("Example.com", "_verify.example.com")).toEqual(["_verify", "_verify.example.com"]);
    expect(at("example.com.", "_verify.Example.COM.")).toEqual(["_verify", "_verify.Example.COM"]);
    expect(at("example.com.", "_verify")).toEqual(["_verify", "_verify.example.com"]);
    expect(at("example.com", "")).toEqual(["@", "example.com"]);
    expect(at("example.com", "Example.com")).toEqual(["@", "example.com"]);
    // Another domain that only ends alike.
    expect(at("example.com", "myexample.com")).toEqual([
      "myexample.com",
      "myexample.com.example.com",
    ]);
  });

  it("finds the usual faults whatever the size of the letters, and none in another state", () => {
    const view = render(
      <Records
        records={[{ ...web, status: "wrong", found: ["Sites.Example.NET.example.com."] }]}
      />,
    );
    expect(part("web", "hint")).toHaveTextContent("Put a dot after the last letter");
    view.rerender(
      <Records records={[{ ...verify, foundAt: "_verify.Example.com.example.com." }]} />,
    );
    expect(part("verify", "hint")).toHaveTextContent("stands twice");
    // The answer of the last check is no news while the next one runs.
    view.rerender(
      <Records
        records={[{ ...web, status: "checking", found: ["sites.example.net.example.com"] }]}
      />,
    );
    expect(part("web", "hint")).toBeNull();
  });

  it("copies a value with its quotes, its blanks and its dot, and shows all of them", async () => {
    const writeText = vi.fn(async (_: string) => {});
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const values = ['"v=DKIM1;  k=rsa; p=MIIB" "IjAN"', "sites.example.net.", " lead"];
    render(
      <Records
        records={values.map((value, at) => ({ ...verify, id: `r${at}`, name: `n${at}`, value }))}
      />,
    );
    for (const [at, value] of values.entries()) {
      const button = part(`r${at}`, "value").parentElement?.querySelector("button");
      await act(async () => button?.click());
      expect(writeText).toHaveBeenLastCalledWith(value);
      expect(part(`r${at}`, "value").textContent).toBe(value);
      // Two blanks are two, also for somebody who marks and copies by hand.
      expect(part(`r${at}`, "value")).toHaveClass("whitespace-pre-wrap");
    }
  });

  it("shows what is wrong with a value that looks like the right one", () => {
    const at = (found: string) => {
      const view = render(<Records records={[{ ...verify, status: "wrong", found: [found] }]} />);
      const text = part("verify", "other").textContent;
      view.unmount();
      return text;
    };
    expect(at(`${verify.value} `)).toBe(`"${verify.value} "`);
    expect(at(`\u200b${verify.value}`)).toBe(`"\\u200b${verify.value}"`);
    expect(at("another")).toBe("another");
  });

  it("keeps the focus on the copy button when the value under it changes", async () => {
    const view = render(<Records />);
    const button = screen.getByRole("button", { name: "Copy the value of the TXT entry" });
    act(() => button.focus());
    view.rerender(
      <Records
        records={[
          { ...verify, value: "new" },
          { ...verify, id: "2", name: "b" },
        ]}
      />,
    );
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleName("Copy the value of the TXT entry _verify");
  });

  it("can write every word in another language", async () => {
    const labels = Object.fromEntries(
      ["type", "name", "value", "state", "optional", "found", "missing", "wrong", "checking"]
        .concat(["copied", "notCopied", "instead", "quoted", "dot", "shortNames", "check"])
        .concat(["checked", "all", "needed", "unchanged", "wait", "failed"])
        .map((name) => [name, "ß"]),
    );
    const functions = Object.fromEntries(
      ["table", "priority", "entry", "copyName", "copyValue", "said", "doubled"].map((name) => [
        name,
        () => "ß",
      ]),
    );
    const { container } = render(
      <Records
        labels={{ ...labels, ...functions }}
        onCheck={() => Promise.reject(new Error("down"))}
        records={[
          { ...verify, optional: true, value: "1", foundAt: "_verify.example.com.example.com" },
          { ...web, value: "2", status: "wrong", found: ["3"] },
          { ...mail, value: "4", name: "5" },
        ]}
      />,
    );
    await act(async () => screen.getAllByRole("button").at(-1)?.click());
    const names = Array.from(container.querySelectorAll("[aria-label]"), (element) =>
      element.getAttribute("aria-label"),
    );
    const words = `${container.textContent} ${names.join(" ")}`;
    expect(words.replace(/TXT|CNAME|MX|_verify|www/g, "")).not.toMatch(/[a-z]{2}/i);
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
