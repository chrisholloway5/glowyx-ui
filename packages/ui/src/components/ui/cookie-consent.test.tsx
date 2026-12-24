import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { readConsent } from "../../lib/consent-record.js";
import {
  ConsentGate,
  CookieConsent,
  CookieConsentActions,
  type CookieConsentProps,
  CookieConsentProvider,
  type CookieConsentProviderProps,
  CookiePreferences,
  CookiePreferencesTrigger,
  useConsent,
} from "./cookie-consent.js";

const categories = [
  { id: "necessary", title: "Necessary", description: "Sign-in and basket.", required: true },
  {
    id: "analytics",
    title: "Analytics",
    description: "Which pages are read.",
    services: [{ name: "_count", purpose: "Counts visits", duration: "13 months" }],
  },
  { id: "marketing", title: "Marketing", description: "Ads on other sites." },
];

/** Each test has a name of its own, since the stores live as long as the page. */
let name = "";
let count = 0;
beforeEach(() => {
  count += 1;
  name = `consent-${count}`;
});
afterEach(() => {
  Reflect.deleteProperty(navigator, "globalPrivacyControl");
  Reflect.deleteProperty(window, "dataLayer");
});

const store = (value: unknown, version?: number) => {
  const text = JSON.stringify({ value, version, at: Date.now() });
  // biome-ignore lint/suspicious/noDocumentCookie: jsdom has no Cookie Store API.
  document.cookie = `${name}=${encodeURIComponent(text)}; path=/`;
};

let mounts = 0;
function Film() {
  mounts += 1;
  return <p>The film</p>;
}
function State() {
  const { consent, decided } = useConsent();
  return <output>{JSON.stringify({ consent, decided })}</output>;
}

type PageProps = Partial<CookieConsentProviderProps> & { question?: CookieConsentProps };

function Page({ question, children, ...props }: PageProps) {
  return (
    <CookieConsentProvider categories={categories} name={name} {...props}>
      <CookieConsent {...question} />
      <main>
        <State />
        {children}
      </main>
      <CookiePreferencesTrigger />
      <CookiePreferences />
    </CookieConsentProvider>
  );
}

const question = () => screen.queryByRole("region", { name: "Cookies" });
const press = (label: string) => userEvent.click(screen.getByRole("button", { name: label }));
const state = () => {
  const text = document.querySelector("output")?.textContent ?? "{}";
  return JSON.parse(text) as { consent: Record<string, boolean>; decided: boolean };
};
const refused = { necessary: true, analytics: false, marketing: false };
const accepted = { necessary: true, analytics: true, marketing: true };

describe("CookieConsent", () => {
  it("asks without taking the focus, with nothing optional allowed", () => {
    render(<Page />);
    expect(question()).toBeInTheDocument();
    expect(document.body).toHaveFocus();
    expect(state()).toEqual({ consent: refused, decided: false });
  });

  it.each(["bar", "corner", "center"] as const)("gives both answers one look: %s", (variant) => {
    render(<Page question={{ variant }} />);
    const accept = screen.getByRole("button", { name: "Accept all" });
    const reject = screen.getByRole("button", { name: "Reject all" });
    expect(accept.className).toBe(reject.className);
    expect(accept.parentElement).toBe(reject.parentElement);
  });

  it.each([
    ["bar", 1],
    ["corner", 1],
    ["center", 0],
  ] as const)(
    "makes room at the end of the page until it is answered: %s",
    async (variant, rooms) => {
      render(<Page question={{ variant }} />);
      const room = () => document.querySelectorAll("[data-slot=cookie-consent-room]");
      expect(room()).toHaveLength(rooms);
      await press("Reject all");
      expect(room()).toHaveLength(0);
    },
  );

  it("keeps a refusal as well as a consent", async () => {
    const { unmount } = render(<Page />);
    await press("Reject all");
    expect(question()).toBeNull();
    expect(state()).toEqual({ consent: refused, decided: true });
    unmount();
    render(<Page />);
    expect(question()).toBeNull();
    await press("Cookie settings");
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "Accept all" }),
    );
    expect(state()).toEqual({ consent: accepted, decided: true });
  });

  it("never shows the question to somebody who has answered, not for one frame", () => {
    store({ analytics: true, marketing: false });
    const seen: unknown[] = [];
    const observer = new MutationObserver(() => seen.push(question()));
    observer.observe(document.body, { childList: true, subtree: true });
    render(<Page />);
    expect(question()).toBeNull();
    expect(state().consent).toEqual({ ...refused, analytics: true });
    observer.disconnect();
    expect(seen.filter(Boolean)).toEqual([]);
  });

  it("asks again for a new version, and for a category that is new", () => {
    store({ analytics: true, marketing: true }, 1);
    const { unmount } = render(<Page version={1} />);
    expect(question()).toBeNull();
    unmount();
    const next = render(<Page version={2} />);
    expect(question()).toBeInTheDocument();
    expect(state().consent).toEqual(refused);
    next.unmount();
    const more = [...categories, { id: "maps", title: "Maps", description: "Shows the way." }];
    render(<Page version={1} categories={more} />);
    expect(question()).toBeInTheDocument();
    expect(state().consent).toEqual({ ...accepted, maps: false });
  });

  it("takes neither Escape nor a click outside for an answer", async () => {
    render(<Page question={{ variant: "center" }} />);
    const dialog = await screen.findByRole("dialog", { name: "Cookies on this site" });
    await waitFor(() => expect(dialog).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    const backdrop = document.querySelector("[data-slot=dialog-backdrop]");
    if (backdrop) await userEvent.click(backdrop);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await press("Reject all");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(state().decided).toBe(true);
  });

  it("starts all switches off, and stores only what was saved", async () => {
    render(<Page />);
    await press("Choose cookies");
    const dialog = await screen.findByRole("dialog", { name: "Cookie settings" });
    const switches = within(dialog).getAllByRole("switch");
    expect(switches).toHaveLength(2);
    for (const each of switches) expect(each).not.toBeChecked();
    const analytics = within(dialog).getByRole("switch", { name: "Analytics" });
    expect(analytics).toHaveAccessibleDescription("Which pages are read.");
    await userEvent.click(analytics);
    // Closed without an answer: nothing is stored, and the question stays.
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(state()).toEqual({ consent: refused, decided: false });

    await press("Choose cookies");
    await userEvent.click(await screen.findByRole("switch", { name: "Analytics" }));
    await press("Save choices");
    expect(state()).toEqual({ consent: { ...refused, analytics: true }, decided: true });
  });

  it("shows what is in a category", async () => {
    render(<Page />);
    await press("Choose cookies");
    await userEvent.click(await screen.findByRole("button", { name: "1 service" }));
    expect(screen.getByText("Counts visits")).toBeInTheDocument();
    expect(screen.getByText("13 months")).toBeInTheDocument();
  });

  it("unfolds the categories in place", async () => {
    render(<Page question={{ variant: "corner", details: "inline" }} />);
    const choose = screen.getByRole("button", { name: "Choose cookies" });
    expect(choose).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(choose);
    expect(choose).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(screen.getByRole("switch", { name: "Marketing" }));
    await press("Save choices");
    expect(state().consent).toEqual({ ...refused, marketing: true });
  });

  it("reports what was taken away", async () => {
    store({ analytics: true, marketing: true });
    const onConsentChange = vi.fn();
    render(<Page onConsentChange={onConsentChange} />);
    // What was answered at another visit is no change.
    expect(onConsentChange).not.toHaveBeenCalled();
    await press("Cookie settings");
    await userEvent.click(await screen.findByRole("switch", { name: "Analytics" }));
    await press("Save choices");
    expect(onConsentChange).toHaveBeenCalledTimes(1);
    expect(onConsentChange).toHaveBeenCalledWith(
      { ...accepted, analytics: false },
      { granted: [], withdrawn: ["analytics"] },
    );
  });

  it("reports a refusal too, though nothing changes by it", async () => {
    const onConsentChange = vi.fn();
    render(<Page onConsentChange={onConsentChange} />);
    await press("Reject all");
    expect(onConsentChange).toHaveBeenCalledExactlyOnceWith(refused, {
      granted: [],
      withdrawn: [],
    });
  });

  it("takes the browser's privacy signal for a refusal, and says so", async () => {
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true, configurable: true });
    render(<Page regionNeedsConsent={false} />);
    expect(question()).toBeNull();
    expect(state()).toEqual({ consent: refused, decided: true });
    await press("Cookie settings");
    expect(await screen.findByText(/Global Privacy Control/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("switch", { name: "Analytics" }));
    await press("Save choices");
    expect(state().consent.analytics).toBe(true);
  });

  it("allows all where nobody has to be asked, until somebody refuses", async () => {
    render(<Page regionNeedsConsent={false} />);
    expect(question()).toBeNull();
    expect(state().consent).toEqual(accepted);
    await press("Cookie settings");
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "Reject all" }),
    );
    expect(state().consent).toEqual(refused);
  });

  it("moves the focus to the page only when it was in the question", async () => {
    const { unmount } = render(<Page />);
    screen.getByRole("button", { name: "Reject all" }).focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("main")).toHaveFocus());
    unmount();

    name = `${name}-b`;
    render(<Page />);
    await press("Choose cookies");
    await userEvent.click(await screen.findByRole("button", { name: "Save choices" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(screen.getByRole("main")).toHaveFocus());

    const footer = screen.getByRole("button", { name: "Cookie settings" });
    footer.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.click(await screen.findByRole("button", { name: "Save choices" }));
    await waitFor(() => expect(footer).toHaveFocus());
  });

  it("allows nothing by default before the browser has said whether it objects", () => {
    // The one who refused last time, or whose browser objects, mustn't be followed until that is read.
    const early = renderToString(<Page regionNeedsConsent={false} />);
    expect(early).toContain("&quot;analytics&quot;:false");
    const film = (props: Partial<CookieConsentProviderProps>) =>
      renderToString(
        <Page regionNeedsConsent={false} serverValue={null} {...props}>
          <ConsentGate category="marketing">
            <Film />
          </ConsentGate>
        </Page>,
      );
    expect(film({})).not.toContain("The film");
    expect(film({ privacySignal: false })).toContain("The film");
    expect(film({ serverValue: { analytics: true, marketing: true } })).toContain("The film");
  });

  it("keeps what was allowed elsewhere when the switches in place are saved", async () => {
    render(
      <Page question={{ variant: "corner", details: "inline" }}>
        <ConsentGate category="marketing">
          <Film />
        </ConsentGate>
      </Page>,
    );
    await press("Allow and show");
    await press("Choose cookies");
    expect(screen.getByRole("switch", { name: "Marketing" })).toBeChecked();
    await userEvent.click(screen.getByRole("switch", { name: "Analytics" }));
    await press("Save choices");
    expect(state().consent).toEqual(accepted);
  });

  it("moves the focus to the switches that unfold in place", async () => {
    render(<Page question={{ variant: "corner", details: "inline" }} />);
    const choose = screen.getByRole("button", { name: "Choose cookies" });
    choose.focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("group", { name: "Cookie settings" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("switch", { name: "Analytics" })).toHaveFocus();
    choose.focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.queryByRole("switch")).toBeNull();
    expect(choose).toHaveFocus();
  });

  it("gives the focus back to its trigger where a press gives a button none, as in Safari", async () => {
    render(<Page />);
    const footer = screen.getByRole("button", { name: "Cookie settings" });
    fireEvent.click(footer);
    await screen.findByRole("dialog");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(footer).toHaveFocus());
  });

  it("goes on asking when there are no preferences to open, or they go away", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const site = (preferences: boolean) => (
      <CookieConsentProvider categories={categories} name={name}>
        <CookieConsent variant="center" />
        {preferences && <CookiePreferences />}
      </CookieConsentProvider>
    );
    const { rerender } = render(site(false));
    await press("Choose cookies");
    expect(warn).toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Cookies on this site" })).toBeInTheDocument();
    rerender(site(true));
    await press("Choose cookies");
    await screen.findByRole("dialog", { name: "Cookie settings" });
    rerender(site(false));
    expect(await screen.findByRole("dialog", { name: "Cookies on this site" })).toBeInTheDocument();
    warn.mockRestore();
  });

  it("says that the choice is saved", async () => {
    render(<Page />);
    await press("Reject all");
    await waitFor(() =>
      expect(screen.getByText("Your cookie choice is saved.")).toBeInTheDocument(),
    );
  });

  it("takes words of the caller's, and more text", () => {
    render(
      <Page
        labels={{ accept: "Alle erlauben", region: "Kekse" }}
        question={{ title: "Dürfen wir?", children: <a href="/privacy">Mehr dazu</a> }}
      />,
    );
    const region = screen.getByRole("region", { name: "Kekse" });
    expect(within(region).getByText("Dürfen wir?")).toBeInTheDocument();
    expect(within(region).getByRole("link", { name: "Mehr dazu" })).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Alle erlauben" })).toBeInTheDocument();
  });

  it("tells Google's tags, the default first", async () => {
    render(<Page consentMode />);
    const sent = () =>
      ((window as unknown as { dataLayer: ArrayLike<unknown>[] }).dataLayer ?? []).map((each) =>
        Array.from(each),
      );
    expect(sent()).toHaveLength(1);
    expect(sent()[0]?.slice(0, 2)).toEqual(["consent", "default"]);
    expect(sent()[0]?.[2]).toMatchObject({ analytics_storage: "denied", ad_storage: "denied" });
    await press("Accept all");
    expect(sent()).toHaveLength(2);
    expect(sent()[1]?.slice(0, 2)).toEqual(["consent", "update"]);
    expect(sent()[1]?.[2]).toMatchObject({ analytics_storage: "granted", ad_user_data: "granted" });
  });

  it("is in the server's HTML when the server knows that nobody has answered", () => {
    expect(renderToString(<Page />)).not.toContain("Reject all");
    expect(renderToString(<Page serverValue={null} />)).toContain("Reject all");
    const known = renderToString(<Page serverValue={{ analytics: true, marketing: false }} />);
    expect(known).not.toContain("Reject all");
  });

  it("has no axe violations, open and shut", async () => {
    render(<Page />);
    await expectNoA11yViolations(document.body);
    await press("Choose cookies");
    await screen.findByRole("dialog");
    await expectNoA11yViolations(document.body);
  });

  it("lets a question of one's own have the two answers", async () => {
    render(
      <CookieConsentProvider categories={categories} name={name}>
        <CookieConsentActions className="gap-6" />
        <State />
      </CookieConsentProvider>,
    );
    expect(document.querySelector("[data-slot=cookie-consent-actions]")).toHaveClass("gap-6");
    await press("Accept all");
    expect(state().consent).toEqual(accepted);
  });

  it("says what is missing", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<CookieConsent />)).toThrow("CookieConsentProvider");
    error.mockRestore();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <CookieConsentProvider categories={categories} name={name}>
        <CookiePreferencesTrigger />
      </CookieConsentProvider>,
    );
    act(() => screen.getByRole("button").click());
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("<CookiePreferences />"));
    warn.mockRestore();
  });
});

describe("ConsentGate", () => {
  it("doesn't mount what is in it before consent, and then puts the focus there", async () => {
    mounts = 0;
    render(
      <Page>
        <ConsentGate category="marketing" actionLabel="Show the film">
          <Film />
        </ConsentGate>
      </Page>,
    );
    expect(mounts).toBe(0);
    expect(screen.getByText(/Marketing/)).toBeInTheDocument();
    await press("Show the film");
    expect(screen.getByText("The film")).toBeInTheDocument();
    expect(document.querySelector("[data-slot=consent-gate]")).toHaveFocus();
    // One film is no answer to all the rest.
    expect(state()).toEqual({ consent: { ...refused, marketing: true }, decided: false });
    expect(question()).toBeInTheDocument();
  });

  it("leaves no trace of a script that waits, and takes a fallback", async () => {
    mounts = 0;
    render(
      <Page>
        <ConsentGate category="analytics" fallback={null}>
          <Film />
        </ConsentGate>
        <ConsentGate category="analytics" fallback={<p>Later</p>}>
          <p>Now</p>
        </ConsentGate>
      </Page>,
    );
    expect(document.querySelectorAll("[data-slot=consent-gate]")).toHaveLength(1);
    expect(screen.getByText("Later")).toBeInTheDocument();
    await press("Accept all");
    expect(mounts).toBeGreaterThan(0);
    expect(screen.getByText("Now")).toBeInTheDocument();
  });

  it("holds its place on the server, without a word", () => {
    const html = renderToString(
      <CookieConsentProvider categories={categories} name={name}>
        <ConsentGate category="marketing">
          <Film />
        </ConsentGate>
      </CookieConsentProvider>,
    );
    expect(html).toContain("invisible");
    expect(html).not.toContain("The film");
  });
});

describe("readConsent", () => {
  const cookie = (value: unknown, version?: number) =>
    `a=1; cookie-consent=${encodeURIComponent(JSON.stringify({ value, version, at: Date.now() }))}`;

  it("reads the answer in a request's cookies", () => {
    expect(readConsent(cookie({ analytics: true }))).toEqual({ analytics: true });
    expect(readConsent(cookie({ analytics: true }, 1), { version: 1 })).toEqual({
      analytics: true,
    });
  });

  it("is null for none, another version, or something else", () => {
    expect(readConsent(null)).toBeNull();
    expect(readConsent(cookie({ analytics: true }, 1), { version: 2 })).toBeNull();
    expect(readConsent(cookie(["analytics"]))).toBeNull();
    expect(readConsent(cookie({ analytics: "yes" }))).toEqual({});
  });
});
