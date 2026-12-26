import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LinkGuard, LinkGuardDialog, type LinkGuardProps, useLinkGuard } from "./link-guard.js";

/** As a Markdown engine leaves it: React knows nothing of the links. */
const answer = `
  <a href="https://news.example/a?session=4711">the report</a>
  <a href="https://docs.example.com/start">the docs</a>
  <a href="https://evil.example/login">bank.example</a>
  <a href="https://evil.example/readme">README.md</a>
  <a href="https://docs.bank.example/help">https://bank.example/help</a>
  <a href="https://xn--pple-43d.com/">your account</a>
  <a href="javascript:alert(1)">the script</a>
  <a href="https://bank.example@evil.example/">the login</a>
  <a href="https://evil.example/a">bank.example/bill.pdf</a>
  <a href="https://docs.example.com/a">Read https://docs.example.com.</a>
  <a href="https://docs.example.com/b">See www.docs.example.com, page 2</a>
  <a href="https://news.example/main">main.go</a>
  <a href="">nowhere</a>
  <a href="#prices">prices</a>
  <a href="/help">help</a>
  <a href="mailto:ada@example.com">mail</a>
`;

function setup(props: Partial<LinkGuardProps> = {}) {
  const view = render(
    // biome-ignore lint/security/noDangerouslySetInnerHtml: the text is this test's own.
    <LinkGuard {...props}>{<div dangerouslySetInnerHTML={{ __html: answer }} />}</LinkGuard>,
  );
  return { ...view, user: userEvent.setup() };
}

function Buttons() {
  const { open } = useLinkGuard();
  return (
    <>
      <button type="button" onClick={() => open("https://news.example/")}>
        Source
      </button>
      <button type="button" onClick={() => open("https://docs.example.com/")}>
        Docs
      </button>
    </>
  );
}

const link = (name: string) => screen.getByRole("link", { name });
const dialog = () => screen.findByRole("alertdialog");

/** Presses a link and says whether the browser would have followed it. */
function press(name: string, init: MouseEventInit = {}, type = "click") {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, ...init });
  // jsdom can't follow a link, and says so.
  const stay = (last: Event) => {
    followed = !last.defaultPrevented;
    last.preventDefault();
  };
  let followed = false;
  window.addEventListener(type, stay, { once: true });
  fireEvent(screen.getByText(name), event);
  return followed;
}

afterEach(() => vi.restoreAllMocks());

describe("LinkGuard", () => {
  it("asks before a link to an unknown site, and shows the whole address", async () => {
    setup();
    expect(press("the report")).toBe(false);
    const box = await dialog();
    expect(box).toHaveAccessibleName("Open this link?");
    expect(box).toHaveAccessibleDescription(
      /^It leads to news\.example\..*https:\/\/news\.example\/a\?session=4711$/,
    );
    const open = within(box).getByRole("link", { name: "Open" });
    expect(open).toHaveAttribute("href", "https://news.example/a?session=4711");
    expect(open).toHaveAttribute("target", "_blank");
    expect(open).toHaveAttribute("rel", "noopener noreferrer");
    await waitFor(() => expect(within(box).getByRole("button", { name: "Cancel" })).toHaveFocus());
  });

  it("leaves trusted sites, its own, jumps and mail to the browser", () => {
    setup({ trusted: ["DOCS.example.com"] });
    for (const name of ["the docs", "nowhere", "prices", "help", "mail"])
      expect(press(name), name).toBe(true);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("trusts one exact host, and none from an entry that names a page", () => {
    setup({ trusted: ["example.com", "https://docs.example.com/other", "www.docs.example.com"] });
    expect(press("the docs")).toBe(false);
  });

  it("takes a function that says which site is trusted", () => {
    setup({ trusted: (url) => url.host.endsWith(".example.com") });
    expect(press("the docs")).toBe(true);
    expect(press("the report")).toBe(false);
  });

  it.each([
    ["Ctrl", { ctrlKey: true }, "click"],
    ["Shift", { shiftKey: true }, "click"],
    ["the middle button", { button: 1 }, "auxclick"],
  ] as const)("asks with %s too", async (_, init, type) => {
    setup();
    expect(press("the report", init, type)).toBe(false);
    expect(await dialog()).toBeInTheDocument();
  });

  it("leaves the right button and a press that is dealt with alone", () => {
    setup();
    expect(press("the report", { button: 2 }, "auxclick")).toBe(true);
    link("the report").addEventListener("click", (event) => event.preventDefault());
    press("the report");
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("asks at once also when the words hold a long row of points", () => {
    render(
      <LinkGuard>
        <a href="https://evil.example/">{`Prices${".".repeat(100_000)}12`}</a>
      </LinkGuard>,
    );
    const began = performance.now();
    fireEvent.click(document.querySelector("a") as HTMLElement);
    expect(performance.now() - began).toBeLessThan(1000);
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it.each(["bank.example", "bank.example/bill.pdf"])(
    "says first that the words %s name another site, and offers no trust then",
    async (name) => {
      setup({ onTrust: () => {} });
      press(name);
      const box = await dialog();
      expect(box).toHaveAccessibleDescription(
        /The link says bank\.example, but it leads to evil\.example\./,
      );
      expect(within(box).queryByRole("checkbox")).toBeNull();
    },
  );

  it.each([
    "README.md",
    "main.go",
    "https://bank.example/help",
    "Read https://docs.example.com.",
    "See www.docs.example.com, page 2",
    "the report",
  ])("finds nothing wrong with the words %s", async (name) => {
    setup({ onTrust: () => {} });
    press(name);
    expect(await dialog()).not.toHaveAccessibleDescription(/The link says/);
    expect(screen.getByRole("checkbox")).toBeInTheDocument();
  });

  it("points out letters that pass for others", async () => {
    setup();
    press("your account");
    expect(await dialog()).toHaveAccessibleDescription(
      /xn--pple-43d\.com.*Some letters of this name look like others/,
    );
  });

  it.each(["the script", "the login"])("never opens %s", async (name) => {
    setup();
    expect(press(name)).toBe(false);
    const box = await dialog();
    expect(box).toHaveAccessibleName("This link can't be opened");
    expect(within(box).queryByRole("link")).toBeNull();
    expect(within(box).getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("tells the app what was opened and what is to be trusted, but not after Cancel", async () => {
    const onOpen = vi.fn();
    const onTrust = vi.fn();
    const { user } = setup({ onOpen, onTrust });
    press("the report");
    await user.click(
      await screen.findByRole("checkbox", { name: "Always open links to news.example" }),
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onTrust).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    press("the report");
    const box = await screen.findByRole("checkbox");
    expect(box).not.toBeChecked();
    await user.click(box);
    window.addEventListener("click", (event) => event.preventDefault(), { once: true });
    fireEvent.click(screen.getByRole("link", { name: "Open" }));
    expect(onTrust).toHaveBeenCalledExactlyOnceWith("news.example");
    expect(onOpen).toHaveBeenCalledOnce();
    expect(String(onOpen.mock.calls[0]?.[0])).toBe("https://news.example/a?session=4711");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("gives the focus back to the link", async () => {
    const { user } = setup();
    press("the report");
    await dialog();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(link("the report")).toHaveFocus());
  });

  it("opens for buttons that aren't links, after the question or at once", async () => {
    const openWindow = vi.spyOn(window, "open").mockReturnValue(null);
    const user = userEvent.setup();
    render(
      <LinkGuard trusted={["docs.example.com"]}>
        <Buttons />
      </LinkGuard>,
    );
    await user.click(screen.getByRole("button", { name: "Docs" }));
    expect(openWindow).toHaveBeenCalledExactlyOnceWith(
      "https://docs.example.com/",
      "_blank",
      "noopener,noreferrer",
    );
    await user.click(screen.getByRole("button", { name: "Source" }));
    expect(await dialog()).toHaveAccessibleDescription(/It leads to news\.example\./);
    expect(openWindow).toHaveBeenCalledOnce();
  });

  it("asks once when one guard stands in another", async () => {
    const outer = vi.fn();
    render(
      <LinkGuard onOpen={outer}>
        <LinkGuard>
          <a href="https://ps/">intranet</a>
        </LinkGuard>
      </LinkGuard>,
    );
    press("intranet");
    const box = await dialog();
    // Not the "ps" of "https".
    expect(box.querySelector("[data-slot=link-guard-host]")?.previousSibling).toHaveTextContent(
      "https://",
    );
    window.addEventListener("click", (event) => event.preventDefault(), { once: true });
    fireEvent.click(within(box).getByRole("link", { name: "Open" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(outer).not.toHaveBeenCalled();
  });

  it("takes other words, by its dialog", async () => {
    setup({
      dialog: <LinkGuardDialog labels={{ title: "Seite öffnen?", leadsTo: (h) => `Nach ${h}.` }} />,
    });
    press("the report");
    expect(await dialog()).toHaveAccessibleName("Seite öffnen?");
    expect(await dialog()).toHaveAccessibleDescription(/^Nach news\.example\./);
  });

  it("keeps a host in one piece in a sentence that runs from right to left", async () => {
    const labels = {
      mismatch: (named: string, host: string) => `כתוב ${named}, אבל הקישור מוביל אל ${host}`,
      trust: (host: string) => `לפתוח תמיד את ${host}`,
    };
    setup({ dialog: <LinkGuardDialog labels={labels} />, onTrust: () => {} });
    press("bank.example");
    const box = await dialog();
    expect(box.textContent).toContain(
      "כתוב \u2066bank.example\u2069, אבל הקישור מוביל אל \u2066evil.example\u2069",
    );
  });

  it("is only its content on a server", () => {
    const html = renderToString(
      <LinkGuard>
        <a href="https://news.example/">News</a>
      </LinkGuard>,
    );
    expect(html).toBe(
      '<div data-slot="link-guard" class=""><a href="https://news.example/">News</a></div>',
    );
  });
});
