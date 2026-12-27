// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, onTestFinished, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ContactProject } from "./contact-project";
import * as data from "./contact-project-data";
import { ContactProjectForm, type ContactProjectFormProps } from "./contact-project-form";

const { labels, services, times, budget, files, place, text } = data;

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

testSectionContract(ContactProject, {
  looks: [{ tone: "muted" }],
  optional: {
    description: null,
    reply: null,
    privacy: null,
    steps: [],
    place: null,
    services: [],
    times: [],
    budget: null,
    files: null,
  },
  data,
  // Shown by an answer, a fault, a draft, a file or a press. The tests below and in the browser look for them.
  later: [
    labels.month,
    labels.chooseMonth,
    labels.sending,
    labels.waiting,
    labels.check,
    labels.noServices,
    labels.noMonth,
    labels.noMessage,
    labels.noName,
    labels.noEmail,
    labels.wrongEmail,
    labels.failed,
    labels.offline,
    labels.cut,
    labels.noScript,
    labels.draft,
    labels.goOn,
    labels.anew,
    labels.sent,
    labels.sentFiles,
    labels.print,
    labels.again,
    labels.phone,
    labels.upload.list,
  ],
});

const show = (props: Partial<ContactProjectFormProps> = {}) => {
  const onSend = vi.fn<NonNullable<ContactProjectFormProps["onSend"]>>(async () => undefined);
  render(
    <ContactProjectForm
      services={services}
      times={times}
      budget={budget}
      files={files}
      reply={text.reply}
      to="Noor Haddad"
      mailTo={place?.email}
      locale="en-GB"
      onSend={onSend}
      {...props}
    />,
  );
  return { onSend, user: userEvent.setup() };
};
type User = ReturnType<typeof userEvent.setup>;

const field = (name: string) => screen.getByLabelText(name, { exact: true });
const press = (user: User) => user.click(screen.getByRole("button", { name: labels.send }));
const fill = async (user: User) => {
  await user.click(screen.getByRole("checkbox", { name: "A shop front" }));
  fireEvent.change(field(labels.message), { target: { value: "A bakery on a corner." } });
  fireEvent.change(field(labels.name), { target: { value: "Ines Varga" } });
  fireEvent.change(field(labels.email), { target: { value: " ines@kelpworth.example " } });
};
const give = (user: User, ...names: string[]) =>
  user.upload(
    document.querySelector("input[type=file]") as HTMLInputElement,
    names.map((name) => new File(["x"], name, { type: "application/pdf" })),
  );
/** What is told of the enquiry, by its terms. */
const told = (term: string) => screen.queryByText(term, { selector: "dt *, dt" })?.closest("div");

it("writes the budget as money, with an answer for those who don't know yet", () => {
  show();
  const group = screen.getByRole("radiogroup", { name: labels.budget });
  expect(
    within(group)
      .getAllByRole("radio")
      .map((one) => one.closest("label")?.textContent?.trim()),
  ).toEqual([
    "Up to €1,000",
    "€1,000 to €3,000",
    "€3,000 to €8,000",
    "More than €8,000",
    "I don't know yet",
  ]);
});

it("takes an enquiry without a budget, and one from somebody who doesn't know yet", async () => {
  const { onSend, user } = show();
  await fill(user);
  await press(user);
  await screen.findByText(labels.sent);
  expect(onSend.mock.calls[0]?.[0]).toMatchObject({
    services: ["shopfront"],
    when: "",
    budget: "",
    message: "A bakery on a corner.",
    email: "ines@kelpworth.example",
    files: [],
  });
  expect(told(labels.budget)).toBeFalsy();

  await user.click(screen.getByRole("button", { name: labels.again }));
  await fill(user);
  const group = screen.getByRole("radiogroup", { name: labels.budget });
  await user.click(within(group).getByRole("radio", { name: labels.unknown }));
  await press(user);
  await screen.findByText(labels.sent);
  expect(onSend.mock.calls[1]?.[0]).toMatchObject({ budget: "unknown" });
  expect(told(labels.budget)?.textContent).toContain(labels.unknown);
});

it("asks for the month only after the answer that needs one", async () => {
  const { onSend, user } = show();
  await fill(user);
  expect(screen.queryByText(labels.month)).toBeNull();
  await user.click(screen.getByRole("radio", { name: "By a certain month" }));
  expect(screen.getByText(labels.month)).toBeTruthy();
  await press(user);
  expect((await screen.findAllByText(labels.noMonth)).length).toBeGreaterThan(0);
  expect(onSend).not.toHaveBeenCalled();
  await user.click(screen.getByRole("radio", { name: "Within three months" }));
  await press(user);
  await screen.findByText(labels.sent);
  expect(onSend.mock.calls[0]?.[0]).toMatchObject({ when: "quarter" });
});

it("offers this month and those of the next two years, and sends the one that is chosen", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 10, 30, 12) });
  onTestFinished(() => void vi.useRealTimers());
  const { onSend, user } = show();
  await fill(user);
  await user.click(screen.getByRole("radio", { name: "By a certain month" }));
  const select = screen.getByRole("combobox", { name: labels.month }) as HTMLSelectElement;
  const months = [...select.options].slice(1);
  expect(months.map(({ value }) => value)).toHaveLength(25);
  expect(months.slice(0, 3).map(({ value, text }) => [value, text])).toEqual([
    ["2026-11", "November 2026"],
    ["2026-12", "December 2026"],
    ["2027-01", "January 2027"],
  ]);
  expect(months.at(-1)?.value).toBe("2028-11");
  await user.selectOptions(select, "2027-01");
  await press(user);
  await screen.findByText(labels.sent);
  expect(onSend.mock.calls[0]?.[0]).toMatchObject({ when: "month", month: "2027-01" });
  expect(told(labels.when)?.textContent).toContain("January 2027");
});

it("asks for the month again when the one in a draft has passed", async () => {
  keepDraft({ when: "month", month: "2020-03" });
  const { user } = show();
  await user.click(screen.getByRole("button", { name: labels.goOn }));
  expect((field(labels.month) as HTMLSelectElement).value).toBe("");
});

it("says what is missing in one place, and in words of its own", async () => {
  const { onSend, user } = show();
  await press(user);
  const summary = (await screen.findByText(labels.check)).closest(
    "[data-slot=error-summary]",
  ) as HTMLElement;
  expect(
    within(summary)
      .getAllByRole("link")
      .map((link) => link.textContent),
  ).toEqual([labels.noServices, labels.noMessage, labels.noName, labels.noEmail]);
  expect(onSend).not.toHaveBeenCalled();
  fireEvent.change(field(labels.email), { target: { value: "ines at kelpworth" } });
  await press(user);
  expect((await screen.findAllByText(labels.wrongEmail)).length).toBeGreaterThan(0);
});

it("sends an enquiry whose file failed, and names that file afterwards", async () => {
  const { onSend, user } = show({
    upload: async ({ file }) => {
      if (file.name === "plan.pdf") throw new TypeError("Failed to fetch");
      return `stored/${file.name}`;
    },
  });
  await fill(user);
  await give(user, "plan.pdf", "wall.pdf");
  await screen.findByText("Upload failed");
  await press(user);
  await screen.findByText(labels.sent);
  expect(onSend.mock.calls[0]?.[0]).toMatchObject({ files: ["stored/wall.pdf"] });
  expect(screen.getByText(labels.lost("plan.pdf"))).toBeTruthy();
  expect(told(labels.sentFiles)?.textContent).toContain("wall.pdf");
});

it("sends what stands in the form once the last file is there, and not what stood there before", async () => {
  let arrive = (_: string) => {};
  const upload = () =>
    new Promise<string>((resolve) => {
      arrive = resolve;
    });
  const { onSend, user } = show({ upload });
  await fill(user);
  await give(user, "wall.pdf");
  await press(user);
  await screen.findByText(labels.waiting);
  // A mistake that somebody sees only now.
  fireEvent.change(field(labels.email), { target: { value: "varga@kelpworth.example " } });
  await user.clear(field(labels.name));
  arrive("stored/wall.pdf");
  // The field says it as soon as it is empty. Here it is the answer that has to be there.
  await waitFor(() => expect(screen.queryByText(labels.waiting)).toBeNull());
  expect(screen.getAllByText(labels.noName).length).toBeGreaterThan(0);
  expect(onSend).not.toHaveBeenCalled();
  await user.type(field(labels.name), "Ines Varga");
  await press(user);
  await screen.findByText(labels.sent);
  expect(onSend.mock.calls[0]?.[0]).toMatchObject({ email: "varga@kelpworth.example" });
  expect(told(labels.email)?.textContent).toContain("varga@kelpworth.example");
});

it("waits for a file that is on its way, and says so", async () => {
  let arrive = (_: string) => {};
  const { onSend, user } = show({
    upload: () =>
      new Promise<string>((resolve) => {
        arrive = resolve;
      }),
  });
  await fill(user);
  await give(user, "wall.pdf");
  await press(user);
  await screen.findByText(labels.waiting);
  expect(onSend).not.toHaveBeenCalled();
  arrive("stored/wall.pdf");
  await screen.findByText(labels.sent);
  expect(onSend.mock.calls[0]?.[0]).toMatchObject({ files: ["stored/wall.pdf"] });
});

const keepDraft = (value: object) =>
  localStorage.setItem(
    "glowyx-draft-contact-project",
    JSON.stringify({ version: 1, at: Date.now() - 86_400_000, value }),
  );

it("sends no month that was chosen before another answer", async () => {
  keepDraft({ when: "quarter", month: "2027-03" });
  const { onSend, user } = show();
  await user.click(screen.getByRole("button", { name: labels.goOn }));
  await fill(user);
  await press(user);
  await screen.findByText(labels.sent);
  expect(onSend.mock.calls[0]?.[0]).toMatchObject({ when: "quarter", month: "" });
});

it("offers a draft and fills in nothing by itself", async () => {
  keepDraft({
    services: ["wall", "gone"],
    when: "soon",
    month: "",
    budget: "0-7",
    message: "A wall",
  });
  const { user } = show();
  await screen.findByText(labels.draft);
  const message = field(labels.message) as HTMLTextAreaElement;
  expect(message.value).toBe("");
  expect(document.body.textContent).not.toContain("A wall");
  expect(screen.queryAllByRole("checkbox", { checked: true })).toEqual([]);

  await user.click(screen.getByRole("button", { name: labels.goOn }));
  expect(message.value).toBe("A wall");
  // Two of its answers aren't offered any more.
  expect(screen.getAllByRole("checkbox", { checked: true })).toEqual([
    screen.getByRole("checkbox", { name: "A painted wall" }),
  ]);
  expect(screen.getAllByRole("radio", { checked: true })).toEqual([
    screen.getByRole("radio", { name: "As soon as you can" }),
  ]);
  expect(screen.queryByText(labels.draft)).toBeNull();
});

it("forgets a draft that nobody wants, and one that was sent", async () => {
  keepDraft({ services: [], when: "", month: "", budget: "", message: "A wall" });
  const { user } = show();
  await user.click(await screen.findByRole("button", { name: labels.anew }));
  expect(localStorage.length).toBe(0);
  expect((field(labels.message) as HTMLTextAreaElement).value).toBe("");

  await fill(user);
  await waitFor(() => expect(localStorage.length).toBe(1), { timeout: 2000 });
  const kept = localStorage.getItem("glowyx-draft-contact-project");
  expect(kept).toContain("A bakery on a corner.");
  expect(kept).not.toMatch(/Ines|kelpworth/);
  expect(screen.getByText(labels.kept).className).not.toContain("invisible");
  await press(user);
  await screen.findByText(labels.sent);
  expect(localStorage.length).toBe(0);
});

it("keeps everything when sending fails, and offers it as an email", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const { user } = show({
    onSend: async () => {
      throw new TypeError("Failed to fetch");
    },
  });
  await fill(user);
  fireEvent.change(field(labels.message), {
    // With half an emoji, as in a text that was cut.
    target: { value: `A bakery & more \ud83d. ${"é".repeat(900)}` },
  });
  await press(user);
  await screen.findByText(labels.failed);
  expect((field(labels.name) as HTMLInputElement).value).toBe("Ines Varga");
  const href = screen.getByRole("link", { name: place?.email ?? "" }).getAttribute("href") ?? "";
  expect(href.length).toBeLessThan(2000);
  const body = decodeURIComponent(href.split("&body=")[1] ?? "");
  expect(body).toContain(`${labels.need}\r\nA shop front`);
  expect(body).toContain("A bakery & more \ufffd.");
  expect(body.endsWith(labels.cut)).toBe(true);
  log.mockRestore();
});

it("shows at its field what a server refuses", async () => {
  const { user } = show({
    onSend: async () => ({ errors: { email: "We can't write to this address." } }),
  });
  await fill(user);
  await press(user);
  expect((await screen.findAllByText("We can't write to this address.")).length).toBeGreaterThan(0);
  expect(field(labels.email).getAttribute("aria-invalid")).toBe("true");
});

it("counts the parts that are there, once each is left", async () => {
  const { user } = show();
  expect(screen.getByText(labels.progress(0, 4))).toBeTruthy();
  await user.click(screen.getByRole("checkbox", { name: "House numbers" }));
  expect(screen.getByText(labels.progress(0, 4))).toBeTruthy();
  await user.click(field(labels.name));
  expect(screen.getByText(labels.progress(1, 4))).toBeTruthy();
  cleanup();
  show({ times: [], budget: null, services: [] });
  expect(screen.getByText(labels.progress(0, 2))).toBeTruthy();
});

it("tells people without scripts where to write to, and keeps their text out of the address", () => {
  const html = renderToString(<ContactProject />);
  expect(html).toMatch(new RegExp(`<noscript>.*${labels.noScript}.*mailto:noor@.*</noscript>`));
  expect(html).toContain('method="post"');
});

it("takes a form of your own", () => {
  render(<ContactProject form={<form aria-label="Mine" />} />);
  expect(screen.getAllByRole("form")).toHaveLength(1);
  expect(screen.getByRole("heading", { name: text.stepsTitle, level: 3 })).toBeTruthy();
});
