// @vitest-environment jsdom
import { act, cleanup, configure, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { MessageFormSend } from "glowyx-ui";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { JobPage } from "./job-page";
import * as data from "./job-page-data";
import { JobPageForm } from "./job-page-form";

// A form of this size takes its time on a busy computer.
configure({ asyncUtilTimeout: 10_000 });
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Ten minutes past midnight in Ghent, and still the last day in London. */
const after = "2030-01-31T23:10:00Z";
const at = (now: string) => vi.useFakeTimers({ now: new Date(now) });
const over = { ...data.job, closes: "2024-01-31" };

testSectionContract(JobPage, {
  level: 1,
  looks: [{ tone: "muted" }, { job: over, now: after }],
  addresses: ["apply"],
  optional: {
    back: null,
    work: [],
    needs: [],
    wishes: [],
    offers: [],
    steps: [],
    people: [],
    questions: [],
    files: null,
    similar: [],
    paper: null,
  },
  data,
  // What is free besides shows once this job is closed, and the zone is the name of a clock.
  later: [data.timeZone, ...data.similar.flatMap(({ title, about = "" }) => [title, about])],
});

const facts = () =>
  Object.fromEntries(
    [...document.querySelectorAll("dl:first-of-type > div")]
      .slice(0, 6)
      .map((one) => [
        one.querySelector("dt")?.textContent ?? "",
        one.querySelector("dd")?.textContent ?? "",
      ]),
  );

it("says right after the title where, for how much and until when", () => {
  render(<JobPage />);
  expect(facts()).toEqual({
    Where: "Ghent, and up to an hour around it",
    Pay: "€2,900 – €3,300 a month, before tax",
    Hours: "30 a week, Monday to Thursday",
    Start: "In March, or when you are free",
    Contract: "For good, after two paid weeks",
    Apply: "Until Thursday, January 31, 2030, midnight in Ghent",
  });
  expect(screen.queryByText("This job is no longer free")).toBeNull();
});

it("says that it is the last day, on that day in the company's zone", () => {
  // In Los Angeles it is still the 30th.
  at("2030-01-31T06:00:00Z");
  render(<JobPage />);
  expect(facts().Apply).toBe("Today is the last day, until midnight in Ghent");
});

it("closes at the company's midnight: no form, no button, the text stays, and what is free is shown", () => {
  at(after);
  render(<JobPage />);
  expect(screen.getByRole("heading", { name: "This job is no longer free" })).toBeDefined();
  expect(facts().Apply).toBe("Closed since Thursday, January 31, 2030");
  expect(screen.queryByRole("form")).toBeNull();
  expect(screen.queryByRole("link", { name: "Apply" })).toBeNull();
  expect(screen.getByRole("heading", { name: "What you need" })).toBeDefined();
  expect(screen.getByRole("link", { name: "Apprentice joiner" })).toBeDefined();
});

const sheet = () => {
  const script = document.querySelector('script[type="application/ld+json"]');
  return script && JSON.parse(script.textContent ?? "");
};

it("gives search engines the facts of a real job while it is open, and never those of the sample", () => {
  const { sample: _sample, ...job } = data.job;
  const { rerender } = render(<JobPage />);
  expect(sheet()).toBeNull();
  rerender(<JobPage job={job} />);
  expect(sheet()).toMatchObject({
    "@type": "JobPosting",
    title: "Gardener, from March",
    // Midnight in Ghent, an hour before that of London.
    validThrough: "2030-01-31T22:59:59.000Z",
    employmentType: "PART_TIME",
    baseSalary: { currency: "EUR", value: { minValue: 2900, maxValue: 3300, unitText: "MONTH" } },
  });
  expect(sheet().description).toContain("<h2>What you need</h2><ul><li>");
  cleanup();
  // A server that knows the time doesn't even send them.
  expect(renderToString(<JobPage job={job} now={after} />)).not.toContain("ld+json");
  // The night after this day the clocks of Auckland go back.
  render(<JobPage job={{ ...job, closes: "2029-03-31" }} timeZone="Pacific/Auckland" />);
  expect(sheet()).toMatchObject({ validThrough: "2029-03-31T10:59:59.000Z" });
  cleanup();
  render(<JobPage job={{ ...job, closes: "2024-01-31" }} />);
  expect(sheet()).toBeNull();
  cleanup();
  render(<JobPage job={{ ...job, closed: true }} />);
  expect(sheet()).toBeNull();
  expect(facts().Apply).toBe("Closed");
});

it("says while one develops that a job doesn't say what it pays", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  render(<JobPage job={{ ...data.job, title: "Somebody nice", pay: null }} />);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('"Somebody nice"'));
  expect(facts().Pay).toBeUndefined();
});

it("gives whoever runs no scripts the address in place of the form", () => {
  const html = renderToString(<JobPage />);
  const instead = /<noscript>.*?<\/noscript>/.exec(html)?.[0].replace(/<[^>]+>|<!--.*?-->/g, "");
  expect(instead).toBe(`${data.labels.noScript} ${data.contact.email}`);
});

const formOf = (onSend: MessageFormSend | undefined, id: string) => (
  <JobPageForm
    job={{ ...data.job, id }}
    timeZone={data.timeZone}
    locale={data.locale}
    contact={data.contact}
    questions={data.questions}
    files={data.files}
    {...(onSend && { onSend })}
  />
);
const drawForm = (onSend: MessageFormSend | undefined, id: string) => render(formOf(onSend, id));

const field = (name: string | RegExp) => screen.getByRole("textbox", { name });

it("names what is missing, keeps what was written and the file, and sends all of it", async () => {
  const user = userEvent.setup();
  const onSend = vi.fn<MessageFormSend>().mockRejectedValueOnce(new Error("Down"));
  const { container } = drawForm(onSend, "kept");
  const file = new File(["%PDF-1.4"], "work.pdf", { type: "application/pdf" });
  await user.upload(container.querySelector<HTMLInputElement>("input[type=file]") as never, file);
  await user.type(field("Name"), "Ama");
  await user.type(field(/still there/), "A wall");
  await user.click(screen.getByRole("button", { name: "Send the application" }));
  const faults = await screen.findByRole("group", { name: "Something is still missing" });
  expect(
    within(faults)
      .getAllByRole("link")
      .map((link) => link.textContent),
  ).toEqual(["Enter your email address.", "No answer yet: From when could you start?"]);
  expect(onSend).not.toHaveBeenCalled();
  expect(screen.getByText("work.pdf")).toBeDefined();

  await user.type(field("Email"), "ama@example");
  await user.type(field(/From when/), "March");
  await user.click(screen.getByRole("button", { name: "Send the application" }));
  await screen.findByRole("link", { name: data.labels.wrongEmail });
  await user.type(field("Email"), ".com");
  await user.click(screen.getByRole("button", { name: "Send the application" }));
  // It may have arrived before the line broke.
  await screen.findByText(/nobody knows whether your application has arrived/);
  // All of it is still there, and can go by mail.
  expect(screen.getByText("work.pdf")).toBeDefined();
  expect(field("Name")).toHaveProperty("value", "Ama");
  const mail = screen.getByRole("link", { name: data.contact.email }).getAttribute("href") ?? "";
  expect(decodeURIComponent(mail)).toContain("Application: Gardener, from March");
  expect(decodeURIComponent(mail)).toContain("A wall");

  await user.click(screen.getByRole("button", { name: "Send the application" }));
  await screen.findByText("We have your application");
  const { formData } = onSend.mock.lastCall?.[1] ?? {};
  expect(formData?.get("job")).toBe("kept");
  // The same one twice is one application, and so it says.
  expect(formData?.get("id")).toMatch(/^\S{10,}$/);
  expect(formData?.get("id")).toBe(onSend.mock.calls[0]?.[1].formData.get("id"));
  expect(formData?.get("still-there")).toBe("A wall");
  expect(formData?.get("files")).toHaveProperty("name", "work.pdf");
  expect(screen.getByText("With it came: work.pdf")).toBeDefined();
  // It went to somebody's own server, so nothing says that it is a sample.
  expect(screen.queryByText(/sample/i)).toBeNull();
});

const fillIn = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(field("Name"), "Ama");
  await user.type(field("Email"), "ama@example.com");
  await user.type(field(/still there/), "A wall");
  await user.type(field(/From when/), "March");
};
const press = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Send the application" }));

it("says of the sample that nothing was sent, before it says anything else", async () => {
  const user = userEvent.setup();
  drawForm(undefined, "sample");
  await fillIn(user);
  await press(user);
  await screen.findByRole("heading", { name: "Nothing was sent. This is a sample" });
  expect(screen.queryByText("We have your application")).toBeNull();
  expect(screen.queryByText(/The answer goes to/)).toBeNull();
});

it("says what is sure without a connection: nothing was sent, and nothing was asked", async () => {
  const user = userEvent.setup();
  const onSend = vi.fn<MessageFormSend>();
  drawForm(onSend, "offline");
  await fillIn(user);
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  await press(user);
  await screen.findByText(/Your application wasn't sent/);
  expect(onSend).not.toHaveBeenCalled();
});

it("lets nobody wait for ever: one can stop it, and after a while it stops by itself", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.spyOn(console, "error").mockImplementation(() => {});
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const signals: AbortSignal[] = [];
  drawForm((_, { signal }) => {
    signals.push(signal);
    return new Promise(() => {});
  }, "silent");
  await fillIn(user);
  await press(user);
  expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(8_500));
  await user.click(screen.getByRole("button", { name: "Stop" }));
  await screen.findByText(/nobody knows whether your application has arrived/);
  expect(signals[0]?.aborted).toBe(true);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Send the application" }));
  // The button turns a moment longer, or it would only flicker.
  await act(() => vi.advanceTimersByTimeAsync(1_000));
  await press(user);
  await act(() => vi.advanceTimersByTimeAsync(29_000));
  expect(signals[1]?.aborted).toBe(false);
  await act(() => vi.advanceTimersByTimeAsync(2_000));
  expect(signals[1]?.aborted).toBe(true);
  expect(screen.getByText(/nobody knows whether your application has arrived/)).toBeDefined();
});

it("names a file that can't be read any more, and sends nothing without it", async () => {
  const user = userEvent.setup();
  const onSend = vi.fn<MessageFormSend>();
  const { container } = drawForm(onSend, "gone");
  const file = new File(["%PDF-1.4"], "work.pdf", { type: "application/pdf" });
  file.slice = () => {
    throw new DOMException("It was changed on the disk", "NotReadableError");
  };
  await user.upload(container.querySelector<HTMLInputElement>("input[type=file]") as never, file);
  await fillIn(user);
  await press(user);
  await screen.findByText(/One of your files can't be read any more/);
  expect(screen.getByText(/moved or changed since you chose it/)).toBeDefined();
  expect(onSend).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: /Remove work\.pdf/ }));
  await press(user);
  await screen.findByText("We have your application");
});

it("never sends to one job what was written for another", async () => {
  const user = userEvent.setup();
  const { rerender } = drawForm(vi.fn(), "one");
  await user.type(field("Name"), "Ama");
  rerender(formOf(vi.fn(), "two"));
  expect(field("Name")).toHaveProperty("value", "");
});

it("knows on the next visit that somebody applied from here, and lets them apply again", async () => {
  const user = userEvent.setup();
  const onSend = vi.fn<MessageFormSend>();
  drawForm(onSend, "again");
  await user.type(field("Name"), "Ama");
  await user.type(field("Email"), "ama@example.com");
  await user.type(field(/still there/), "A wall");
  await user.type(field(/From when/), "March");
  await user.click(screen.getByRole("button", { name: "Send the application" }));
  await screen.findByText("We have your application");
  await waitFor(() => expect(JSON.stringify(localStorage)).toContain("applied"));
  // The day, and nothing that says who.
  expect(JSON.stringify(localStorage)).not.toContain("Ama");
  cleanup();
  drawForm(onSend, "again");
  await screen.findByText(/^You applied here on /);
  expect(screen.queryByRole("textbox")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Apply again" }));
  await waitFor(() => expect(document.activeElement).toBe(field("Name")));
});

it("stays as it is for somebody who has begun, also when another tab has sent one", async () => {
  drawForm(vi.fn(), "twice");
  await userEvent.type(field("Name"), "Ama");
  const note = JSON.stringify({ value: "2026-12-01", at: Date.now() });
  localStorage.setItem("job-page-twice-applied", note);
  act(() => void window.dispatchEvent(new StorageEvent("storage")));
  expect(field("Name")).toHaveProperty("value", "Ama");
  cleanup();
  drawForm(vi.fn(), "twice");
  await screen.findByText(/^You applied here on /);
});

it("doesn't vanish at midnight from under somebody who has begun", async () => {
  at("2030-01-31T22:59:00Z");
  drawForm(vi.fn(), "late");
  const name = field("Name") as HTMLInputElement;
  await act(async () => {
    name.focus();
    const { set } = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value") ?? {};
    set?.call(name, "Ama");
    name.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => vi.advanceTimersByTime(3 * 60_000));
  expect(screen.getByText(/The last day is over/)).toBeDefined();
  expect(field("Name")).toHaveProperty("value", "Ama");
  cleanup();
  drawForm(vi.fn(), "late");
  await act(async () => vi.advanceTimersByTime(1000));
  expect(screen.queryByRole("form")).toBeNull();
});
