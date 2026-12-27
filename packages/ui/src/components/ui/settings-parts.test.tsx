import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { FormResult } from "../../hooks/use-form-submit.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Input } from "./input.js";
import { SaveBar } from "./save-bar.js";
import {
  SettingsForm,
  type SettingsFormProps,
  SettingsLastChange,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelLock,
  SettingsPanelTitle,
  useSettingsBar,
  useSettingsChanges,
  useSettingsLock,
} from "./settings-parts.js";
import { Switch } from "./switch.js";

type Values = { [name: string]: unknown };

function Text({ name, defaultValue }: { name: string; defaultValue?: string }) {
  return (
    <Field name={name}>
      <FieldLabel>{name}</FieldLabel>
      <Input defaultValue={defaultValue} required {...useSettingsLock()} />
      <FieldDescription>About {name}</FieldDescription>
      <FieldError />
    </Field>
  );
}

function News({ defaultChecked }: { defaultChecked: boolean }) {
  return (
    <Field name="news">
      <FieldLabel>news</FieldLabel>
      <Switch defaultChecked={defaultChecked} {...useSettingsLock()} />
    </Field>
  );
}

/** One field brings another. */
function NewsWithTopic({ first }: { first: Values }) {
  const [isOn, setIsOn] = useState(first.news === true);
  return (
    <>
      <Field name="news">
        <FieldLabel>news</FieldLabel>
        <Switch checked={isOn} onCheckedChange={setIsOn} />
      </Field>
      {isOn && <Text name="topic" defaultValue="All" />}
    </>
  );
}

function Panel({
  title,
  lock,
  extra,
  ...props
}: Omit<SettingsFormProps<Values>, "children" | "title"> & {
  title: string;
  lock?: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <SettingsForm<Values> {...props}>
      {(first) => (
        <>
          <SettingsPanelHeader>
            <SettingsPanelTitle>{title}</SettingsPanelTitle>
          </SettingsPanelHeader>
          {lock}
          <SettingsPanelBody>
            {Object.entries(first).map(([name, value]) =>
              typeof value === "boolean" ? (
                <News key={name} defaultChecked={value} />
              ) : (
                <Text key={name} name={name} defaultValue={String(value)} />
              ),
            )}
            {extra}
          </SettingsPanelBody>
          <SettingsPanelFooter />
        </>
      )}
    </SettingsForm>
  );
}

/** Keeps what was saved, as a page does that hears from its server. */
function Page({ reply }: { reply: (values: Values) => Values }) {
  const [values, setValues] = useState<Values>({ name: "Ada", city: "Leeds" });
  return (
    <>
      <Panel
        title="Profile"
        values={values}
        action={async (given) => {
          setValues(reply(given));
        }}
      />
      <button type="button" onClick={() => setValues({ name: "Bo", city: "York" })}>
        Somebody else
      </button>
    </>
  );
}

const Plan = () => <SettingsPanelLock reason="Part of the Studio plan" />;
const Bar = () => <SaveBar {...useSettingsBar()} />;
const Count = () => <output>{useSettingsChanges()}</output>;

const ok = async () => {};
const field = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });
const panel = (name: string) => within(screen.getByRole("region", { name }));
const save = (name: string) => userEvent.click(panel(name).getByRole("button", { name: "Save" }));
const state = (name: string) => screen.getByRole("region", { name }).getAttribute("data-state");
const type = async (name: string, text: string) => {
  await userEvent.clear(field(name));
  await userEvent.type(field(name), text);
};
/** What stands beside its Save, and not what is only said. */
const beside = (name: string) =>
  screen.getByRole("region", { name }).querySelector("[data-slot=settings-panel-actions] > span")
    ?.textContent;
/** It compares in the next frame, so that a test can wait for what must not come. */
const nextLook = () => act(() => new Promise((done) => setTimeout(done, 60)));
const reaches = (name: string, wanted: string) => waitFor(() => expect(state(name)).toBe(wanted));

describe("SettingsPanel", () => {
  it("is a section named by its title, whose level can change", async () => {
    const { container } = render(
      <SettingsPanel id="team" className="mine" tone="danger" layout="plain">
        <SettingsPanelHeader>
          <SettingsPanelTitle render={<h3 />}>Delete the team</SettingsPanelTitle>
          <SettingsPanelDescription>There is no way back.</SettingsPanelDescription>
        </SettingsPanelHeader>
        <SettingsPanelBody>Everything goes.</SettingsPanelBody>
        <SettingsPanelFooter note="In 14 days">
          <button type="button">Delete</button>
        </SettingsPanelFooter>
      </SettingsPanel>,
    );
    const region = screen.getByRole("region", { name: "Delete the team" });
    expect(region).toHaveAttribute("id", "team");
    expect(region).toHaveClass("mine");
    expect(region).toHaveAttribute("data-tone", "danger");
    expect(screen.getByRole("heading", { level: 3 })).toBeInTheDocument();
    // Without a form there is nothing to save.
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("draws no foot with nothing in it", () => {
    render(
      <SettingsPanel aria-label="Empty">
        <SettingsPanelFooter data-testid="foot" />
      </SettingsPanel>,
    );
    expect(screen.queryByTestId("foot")).toBeNull();
    expect(screen.getByRole("region", { name: "Empty" })).toBeInTheDocument();
  });
});

describe("SettingsPanelLock", () => {
  const locked = (
    action: () => Promise<void>,
    reason: string | null = "Managed by your school",
  ) => (
    <Panel
      title="Profile"
      values={{ name: "Ada", news: true }}
      action={action}
      lock={<SettingsPanelLock reason={reason} action={<a href="/who">Who?</a>} />}
    />
  );

  it("describes each field by its reason, leaves them readable and sends nothing", async () => {
    const action = vi.fn(ok);
    const { container } = render(locked(action));
    expect(state("Profile")).toBe("locked");
    expect(field("name")).toHaveAttribute("readonly");
    expect(field("name")).toBeEnabled();
    expect(field("name")).toHaveAccessibleDescription("Managed by your school About name");
    expect(screen.getByRole("switch")).toHaveAttribute("aria-readonly", "true");
    expect(screen.getByRole("switch")).toHaveAccessibleDescription("Managed by your school");
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    fireEvent.submit(field("name"));
    expect(action).not.toHaveBeenCalled();
    await expectNoA11yViolations(container);
  });

  it("is locked in a server's page already", () => {
    expect(renderToString(locked(ok))).toMatch(/<input[^>]*readonly=""/i);
  });

  it("locks from inside a component of one's own, and not without a reason", async () => {
    const { rerender } = render(
      <Panel title="Look" values={{ a: "1" }} action={ok} lock={<Plan />} />,
    );
    await reaches("Look", "locked");
    expect(field("a")).toHaveAttribute("readonly");
    rerender(<Panel title="Look" values={{ a: "1" }} action={ok} />);
    await reaches("Look", "clean");
    expect(field("a")).not.toHaveAttribute("readonly");
    rerender(locked(ok, null));
    expect(screen.queryByText("Who?")).toBeNull();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });
});

describe("SettingsForm", () => {
  it("saves its own values, and leaves what was typed in another", async () => {
    const action = vi.fn(ok);
    const other = vi.fn(ok);
    render(
      <StrictMode>
        <Panel title="Profile" values={{ name: "Ada", news: true }} action={action} />
        <Panel title="Address" values={{ city: "Leeds" }} action={other} />
      </StrictMode>,
    );
    expect(panel("Address").getByRole("button")).toHaveAccessibleDescription("Address");
    await type("name", "Bo");
    await userEvent.click(screen.getByRole("switch"));
    await type("city", "York");
    await reaches("Address", "changed");
    await save("Profile");
    await reaches("Profile", "saved");
    expect(action).toHaveBeenCalledTimes(1);
    expect(action.mock.calls[0]).toEqual([{ name: "Bo", news: false }, expect.anything()]);
    expect(beside("Profile")).toBe("Saved");
    expect(other).not.toHaveBeenCalled();
    expect(field("city")).toHaveValue("York");
    expect(state("Address")).toBe("changed");
    // Until the next change.
    await type("name", "Cy");
    await reaches("Profile", "changed");
    expect(beside("Profile")).toBeUndefined();
  });

  it("says that there is nothing to save, and sends nothing", async () => {
    const action = vi.fn(ok);
    render(<Panel title="Profile" values={{ name: "Ada" }} action={action} />);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(beside("Profile")).toBe("Nothing to save");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Nothing to save"));
    // Typed and taken back is no change.
    await userEvent.type(field("name"), "x{Backspace}");
    await userEvent.click(button);
    expect(action).not.toHaveBeenCalled();
  });

  it("shows what the server kept, whether it answers with it or the page does", async () => {
    render(
      <>
        <Panel
          title="Address"
          values={{ street: "Mill Lane" }}
          action={async ({ street }) => ({ ok: true, data: { street: String(street).trim() } })}
        />
        <Page reply={({ name, city }) => ({ name: String(name).trim(), city })} />
      </>,
    );
    // The same as before, so the page's values would say nothing.
    await userEvent.type(field("street"), "  ");
    await reaches("Address", "changed");
    await save("Address");
    await reaches("Address", "saved");
    expect(field("street").value).toBe("Mill Lane");
    await type("name", " Bo ");
    await save("Profile");
    await reaches("Profile", "saved");
    expect(field("name").value).toBe("Bo");
    expect(screen.queryByRole("button", { name: "Show the new values" })).toBeNull();
    await save("Profile");
    expect(beside("Profile")).toBe("Nothing to save");
  });

  it("keeps what somebody types when others save, and offers theirs", async () => {
    render(<Page reply={(values) => values} />);
    await type("name", "Ada B");
    await reaches("Profile", "changed");
    await userEvent.click(screen.getByRole("button", { name: "Somebody else" }));
    // The one that nobody has touched follows by itself.
    expect(field("city")).toHaveValue("York");
    expect(field("name")).toHaveValue("Ada B");
    expect(panel("Profile").getByText(/changed elsewhere/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show the new values" }));
    expect(field("name")).toHaveValue("Bo");
    expect(field("name")).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Show the new values" })).toBeNull();
    await reaches("Profile", "clean");
  });

  it("offers what others saved also after a save of one's own", async () => {
    render(<Page reply={(values) => values} />);
    await type("name", "Cy");
    await save("Profile");
    await reaches("Profile", "saved");
    await type("city", "Hull");
    await userEvent.click(screen.getByRole("button", { name: "Somebody else" }));
    expect(field("name")).toHaveValue("Bo");
    expect(field("city")).toHaveValue("Hull");
    await userEvent.click(await screen.findByRole("button", { name: "Show the new values" }));
    expect(field("city")).toHaveValue("York");
  });

  it("passes over values that it has no field for", async () => {
    const whole = { id: "w1", name: "Ada", seats: 4 };
    const drawn = (values: Values) => (
      <SettingsForm<Values>
        values={values}
        action={async (given) => ({ ok: true, data: { ...whole, ...given, seats: 5 } })}
      >
        <SettingsPanelHeader>
          <SettingsPanelTitle>Profile</SettingsPanelTitle>
        </SettingsPanelHeader>
        <SettingsPanelBody>
          <Text name="name" defaultValue="Ada" />
        </SettingsPanelBody>
        <SettingsPanelFooter />
      </SettingsForm>
    );
    const { rerender } = render(drawn(whole));
    rerender(drawn({ ...whole, seats: 9 }));
    await nextLook();
    expect(state("Profile")).toBe("clean");
    await type("name", "Bo");
    await save("Profile");
    await reaches("Profile", "saved");
    await nextLook();
    expect(state("Profile")).toBe("saved");
  });

  it("follows rows that somebody else has added or removed, and asks nobody about them", async () => {
    const heard = vi.fn();
    const drawn = (links: string[]) => (
      <SettingsForm<Values>
        values={{ "links[0]": links[0] ?? [], "links[1]": links[1] ?? [] }}
        action={ok}
        labels={{ changedElsewhere: "News" }}
      >
        <SettingsPanelHeader>
          <SettingsPanelTitle>Links</SettingsPanelTitle>
        </SettingsPanelHeader>
        <SettingsPanelBody>
          {links.map((link, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a row is its place
            <input key={at} aria-label={`links[${at}]`} name={`links[${at}]`} defaultValue={link} />
          ))}
        </SettingsPanelBody>
      </SettingsForm>
    );
    const { container, rerender } = render(drawn(["a"]));
    const observer = new MutationObserver(() => {
      if (container.textContent?.includes("News")) heard();
    });
    observer.observe(container, { subtree: true, childList: true, characterData: true });
    rerender(drawn(["a", "b"]));
    await nextLook();
    expect(state("Links")).toBe("clean");
    rerender(drawn(["a"]));
    await nextLook();
    expect(state("Links")).toBe("clean");
    // It is said aloud a moment later, if at all.
    await act(() => new Promise((done) => setTimeout(done, 400)));
    expect(heard).not.toHaveBeenCalled();
    observer.disconnect();
  });

  it("takes what is switched on while it saves for a change", async () => {
    let answer = () => {};
    const action = vi.fn(() => new Promise<void>((done) => (answer = done)));
    render(<Panel title="Profile" values={{ name: "Ada", news: false }} action={action} />);
    await type("name", "Bo");
    await save("Profile");
    expect(state("Profile")).toBe("saving");
    await userEvent.click(screen.getByRole("switch"));
    await act(async () => answer());
    await nextLook();
    expect(state("Profile")).toBe("changed");
    await save("Profile");
    expect(action).toHaveBeenLastCalledWith({ name: "Bo", news: true }, expect.anything());
  });

  it("names its Save by a title that has an id of its own", () => {
    render(
      <SettingsForm action={ok}>
        <SettingsPanelTitle id="mine">Profile</SettingsPanelTitle>
        <SettingsPanelFooter />
      </SettingsForm>,
    );
    expect(screen.getByRole("region", { name: "Profile" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toHaveAccessibleDescription("Profile");
  });

  it("puts back a field that comes with another one", async () => {
    render(
      <>
        <SettingsForm<Values> save="bar" values={{ news: true }} action={ok} aria-label="News">
          {(first) => <NewsWithTopic first={first} />}
        </SettingsForm>
        <Bar />
      </>,
    );
    const press = async (name: string) =>
      userEvent.click(await screen.findByRole("button", { name }));
    await type("topic", "Plans");
    await press("Save");
    await reaches("News", "saved");
    await userEvent.click(screen.getByRole("switch"));
    await reaches("News", "changed");
    await press("Discard");
    await reaches("News", "clean");
    expect(field("topic")).toHaveValue("Plans");
  });

  it("says why it failed, keeps what was typed and goes to the field that is wrong", async () => {
    const replies: FormResult<Values>[] = [
      { ok: false, message: "The name is locked for a day." },
      { ok: false, retryAfter: 30 },
      { ok: false, errors: { name: "Somebody has that name." } },
    ];
    render(
      <Panel
        title="Profile"
        values={{ name: "Ada" }}
        action={async () => replies.shift()}
        labels={{ wait: "Try later.", error: "Fehler:" }}
      />,
    );
    await type("name", "Bo");
    await save("Profile");
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Fehler: The name is locked for a day."),
    );
    expect(state("Profile")).toBe("error");
    await save("Profile");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Try later."));
    await save("Profile");
    expect(await screen.findByText("Somebody has that name.")).toBeInTheDocument();
    await waitFor(() => expect(field("name")).toHaveFocus());
    expect(field("name")).toHaveValue("Bo");
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  });

  it("asks once before leaving, however many panels have changes", async () => {
    const onLeave = vi.fn((event: Event) => event.preventDefault());
    render(
      <>
        <Panel title="Profile" values={{ name: "Ada" }} action={ok} />
        <Panel title="Address" values={{ city: "Leeds" }} action={ok} />
        <a href="/plans">Plans</a>
      </>,
    );
    screen.getByRole("link").addEventListener("click", onLeave);
    await type("name", "Bo");
    await type("city", "York");
    await reaches("Address", "changed");
    await userEvent.click(screen.getByRole("link"));
    expect(onLeave).not.toHaveBeenCalled();
    expect(await screen.findAllByRole("alertdialog")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await userEvent.click(screen.getByRole("link"));
    await userEvent.click(await screen.findByRole("button", { name: "Leave" }));
    await waitFor(() => expect(onLeave).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("asks once where one panel has a Save of its own and another leaves it to the bar", async () => {
    const onLeave = vi.fn((event: Event) => event.preventDefault());
    render(
      <>
        <Panel title="Profile" values={{ name: "Ada" }} action={ok} save="bar" />
        <Panel title="Address" values={{ city: "Leeds" }} action={ok} />
        <a href="/plans">Plans</a>
        <Bar />
      </>,
    );
    const link = screen.getByRole("link");
    link.addEventListener("click", onLeave);
    await type("name", "Bo");
    await type("city", "York");
    await reaches("Address", "changed");
    await userEvent.click(link);
    await userEvent.click(await screen.findByRole("button", { name: "Leave" }));
    await waitFor(() => expect(onLeave).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    // The bar asks for itself once the other is saved.
    await save("Address");
    await reaches("Address", "saved");
    await act(() => new Promise((done) => setTimeout(done, 1200)));
    await userEvent.click(link);
    expect(await screen.findAllByRole("alertdialog")).toHaveLength(1);
    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it("goes on asking when the panel that asks is saved and another isn't", async () => {
    const onLeave = vi.fn((event: Event) => event.preventDefault());
    let answer = () => {};
    const slow = () => new Promise<void>((done) => (answer = done));
    render(
      <>
        <Panel title="Profile" values={{ name: "Ada" }} action={slow} />
        <Panel title="Address" values={{ city: "Leeds" }} action={ok} />
        <a href="/plans">Plans</a>
      </>,
    );
    screen.getByRole("link").addEventListener("click", onLeave);
    await type("name", "Bo");
    await type("city", "York");
    await reaches("Address", "changed");
    await save("Profile");
    await userEvent.click(screen.getByRole("link"));
    await screen.findByRole("alertdialog");
    await act(async () => answer());
    await nextLook();
    expect(onLeave).not.toHaveBeenCalled();
    expect(screen.getAllByRole("alertdialog")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Leave" }));
    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it("lets the browser ask when its own question can't be fetched", async () => {
    vi.resetModules();
    vi.doMock("../../lib/settings-leave.js", () => {
      throw new Error("no network");
    });
    const { SettingsForm: Fresh } = await import("./settings-parts.js");
    const asked = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    const onLeave = vi.fn((event: Event) => event.preventDefault());
    render(
      <>
        <Fresh values={{ name: "Ada" }} action={ok}>
          <input name="name" aria-label="name" defaultValue="Ada" />
        </Fresh>
        <a href="/plans">Plans</a>
      </>,
    );
    const link = screen.getByRole("link");
    link.addEventListener("click", onLeave);
    await userEvent.type(screen.getByRole("textbox"), "!");
    await nextLook();
    expect(asked).not.toHaveBeenCalled();
    await userEvent.click(link);
    await waitFor(() => expect(asked).toHaveBeenCalledTimes(1));
    expect(asked.mock.lastCall?.[0]).toContain("Leave without saving?");
    expect(onLeave).not.toHaveBeenCalled();
    await userEvent.click(link);
    await waitFor(() => expect(onLeave).toHaveBeenCalledTimes(1));
    asked.mockRestore();
    vi.doUnmock("../../lib/settings-leave.js");
  });

  it("asks nobody about what a lock keeps from being saved", async () => {
    const drawn = (lock?: ReactNode) => (
      <>
        <Panel title="Profile" values={{ name: "Ada" }} action={ok} lock={lock} />
        <a href="/plans">Plans</a>
      </>
    );
    const onLeave = vi.fn((event: Event) => event.preventDefault());
    const { rerender } = render(drawn());
    screen.getByRole("link").addEventListener("click", onLeave);
    await type("name", "Bo");
    await reaches("Profile", "changed");
    rerender(drawn(<Plan />));
    await userEvent.click(screen.getByRole("link"));
    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it("asks nobody when it is saved, or with guard off", async () => {
    const onLeave = vi.fn((event: Event) => event.preventDefault());
    render(
      <>
        <Panel title="Profile" values={{ name: "Ada" }} action={ok} />
        <Panel title="Draft" values={{ note: "" }} guard={false} action={ok} />
        <a href="/plans">Plans</a>
      </>,
    );
    screen.getByRole("link").addEventListener("click", onLeave);
    await type("name", "Bo");
    await type("note", "Later");
    await save("Profile");
    await reaches("Profile", "saved");
    await userEvent.click(screen.getByRole("link"));
    expect(onLeave).toHaveBeenCalledTimes(1);
  });
});

describe("SettingsLastChange", () => {
  const known = { at: "2026-05-12T14:20:00Z", locale: "en-US", timeZone: "UTC" };

  it("says when and by whom, with the whole date, and nothing without a time", () => {
    const { container, rerender } = render(<SettingsLastChange {...known} by="Priyanka" />);
    expect(container).toHaveTextContent(/^Last changed May 12, 2026, 2:20.PM by Priyanka$/);
    expect(container.querySelector("time")).toHaveAttribute("datetime", "2026-05-12T14:20:00.000Z");
    rerender(<SettingsLastChange {...known} labels={{ changed: (when) => `Zuletzt: ${when}` }} />);
    expect(container).toHaveTextContent(/^Zuletzt: May 12/);
    rerender(<SettingsLastChange {...known} at={null} by="Priyanka" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("goes over to what is saved on the page, by you, unless it is told not to", async () => {
    const foot = (follow?: boolean) => (
      <SettingsPanelFooter note={<SettingsLastChange {...known} by="Priyanka" follow={follow} />} />
    );
    const action = vi.fn(async () => ({ ok: true }) as const);
    render(
      <>
        <Panel title="Team" values={{ name: "Ada", news: true }} action={action} extra={foot()} />
        <Panel
          title="Other"
          values={{ name: "Ada", news: true }}
          action={action}
          extra={foot(false)}
        />
      </>,
    );
    const user = userEvent.setup();
    for (const title of ["Team", "Other"]) {
      const panel = within(screen.getByRole("region", { name: title }));
      await user.type(panel.getByLabelText("name"), "!");
      await user.click(panel.getAllByRole("button", { name: "Save" })[0] as HTMLElement);
    }
    await waitFor(() => expect(action).toHaveBeenCalledTimes(2));
    const said = (title: string) =>
      screen.getByRole("region", { name: title }).querySelector("time");
    await waitFor(() => expect(said("Team")).toHaveTextContent(/by you$/));
    expect(Date.parse(said("Team")?.dateTime ?? "")).toBeGreaterThan(Date.now() - 60_000);
    expect(said("Other")).toHaveTextContent(/by Priyanka$/);
  });
});

describe("SettingsLastChange after a save of one's own", () => {
  const foot = (at: string, by?: string) => (
    <Panel
      title="Team"
      values={{ name: "Ada" }}
      action={ok}
      extra={<SettingsLastChange at={at} by={by} locale="en-US" timeZone="UTC" />}
    />
  );
  const later = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

  it("says so when somebody else has changed it since", async () => {
    const { container, rerender } = render(foot("2026-05-12T14:20:00Z", "Priyanka"));
    await type("name", "Bo");
    await save("Team");
    await waitFor(() => expect(container.querySelector("time")).toHaveTextContent(/by you$/));
    // The server's clock is a little ahead, and names nobody: it is still one's own.
    rerender(foot(later(1)));
    expect(container.querySelector("time")).toHaveTextContent(/by you$/);
    rerender(foot(later(5), "Priyanka"));
    expect(container.querySelector("time")).toHaveTextContent(/by Priyanka$/);
  });
});

describe("useSettingsChanges", () => {
  it("counts what isn't saved on the page, and nothing that is locked", async () => {
    const values = { name: "Ada", news: true };
    render(
      <>
        <Count />
        <Panel title="Team" values={values} action={async () => {}} />
        <Panel title="Bar" values={values} action={async () => {}} save="bar" />
      </>,
    );
    const user = userEvent.setup();
    const field = (title: string) =>
      within(screen.getByRole("region", { name: title })).getByLabelText("name");
    await user.type(field("Team"), "!");
    await user.type(field("Bar"), "!");
    await waitFor(() => expect(document.querySelector("output")).toHaveTextContent("2"));
    await user.type(field("Bar"), "{Backspace}");
    await waitFor(() => expect(document.querySelector("output")).toHaveTextContent("1"));
  });
});

describe("useSettingsBar", () => {
  const three = (actions: Record<"a" | "b" | "c", SettingsFormProps<Values>["action"]>) => (
    <>
      <Panel save="bar" title="A" values={{ a: "1" }} action={actions.a} />
      <Panel save="bar" title="B" values={{ b: "1" }} action={actions.b} />
      <Panel save="bar" title="C" values={{ c: "1" }} action={actions.c} />
      <Bar />
    </>
  );
  const bar = () => screen.findByRole("region", { name: "Unsaved changes" });

  it("saves the panels that changed with one press, also what the server trims", async () => {
    const actions = {
      a: vi.fn(async ({ a }: Values) => ({ ok: true as const, data: { a: String(a).trim() } })),
      b: vi.fn(ok),
      c: vi.fn(ok),
    };
    render(three(actions));
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    await type("a", "2 ");
    await type("b", "2");
    await waitFor(async () => expect(await bar()).toHaveTextContent("2 unsaved changes"));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(async () => expect(await bar()).toHaveTextContent("Saved"));
    expect([actions.a, actions.b, actions.c].map((action) => action.mock.calls.length)).toEqual([
      1, 1, 0,
    ]);
    expect(field("a").value).toBe("2");
    await waitFor(() => expect(screen.queryByRole("button", { name: "Save" })).toBeNull(), {
      timeout: 4000,
    });
  });

  it("stays with the panel that failed, and puts it back with Discard", async () => {
    render(three({ a: ok, b: async () => ({ ok: false, message: "B is closed today." }), c: ok }));
    await type("a", "2");
    await type("b", "2");
    await userEvent.click(within(await bar()).getByRole("button", { name: "Save" }));
    await waitFor(async () => expect(await bar()).toHaveTextContent("B is closed today."));
    expect(state("A")).toBe("saved");
    expect(state("B")).toBe("error");
    // The bar has said it aloud.
    expect(screen.queryByRole("alert")).toBeNull();
    await userEvent.click(within(await bar()).getByRole("button", { name: "Discard" }));
    await reaches("B", "clean");
    expect(field("b")).toHaveValue("1");
    expect(field("a")).toHaveValue("2");
  });
});
