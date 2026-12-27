import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ShareAction,
  ShareActions,
  type ShareContent,
  type ShareService,
  useShare,
} from "./share-actions.js";
import { ShareMenu } from "./share-menu.js";

const url = "https://kelpworth.example/guides/tides";
const title = "Tides & currents: a guide";
const harbour: ShareService = {
  id: "harbour",
  label: "Share on Harbour Social",
  icon: <svg aria-hidden="true" />,
  href: (address, name) =>
    `https://harbour.example/new?link=${encodeURIComponent(address)}&text=${encodeURIComponent(name)}`,
};

/** Gives the browser a share sheet, which jsdom hasn't. */
function sheet(answer: () => Promise<void> = async () => {}) {
  const share = vi.fn(answer);
  Object.defineProperty(navigator, "share", { configurable: true, value: share });
  return share;
}
const refuse = (name: string) => () => Promise.reject(new DOMException("no", name));

const button = (name: string) => screen.getByRole("button", { name });
const link = (name: string | RegExp) => screen.getByRole<HTMLAnchorElement>("link", { name });
/** What an email program makes of a link. */
const mail = (href: string) => new URL(href).searchParams;
const names = (root: Element) =>
  Array.from(
    root.querySelectorAll("button, a"),
    (each) => each.getAttribute("aria-label") ?? each.textContent,
  );
const actions = (root: Element) =>
  Array.from(root.querySelectorAll("[data-action]"), (each) => each.getAttribute("data-action"));
const said = () =>
  Array.from(document.querySelectorAll("[role=status]"), (each) => each.textContent).join("");
const clipboard = () => navigator.clipboard.readText();

let user: ReturnType<typeof userEvent.setup>;
beforeEach(async () => {
  user = userEvent.setup();
  await navigator.clipboard.writeText("from before");
  document.title = "Tides – Kelpworth";
  window.history.replaceState(null, "", "/guides/tides?utm_source=mail&page=2#low-water");
});
afterEach(() => {
  Reflect.deleteProperty(navigator, "share");
  for (const each of document.head.querySelectorAll("link")) each.remove();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("ShareActions", () => {
  it("is a named group of buttons that say what they do", async () => {
    const { container } = render(<ShareActions />);
    const group = screen.getByRole("group", { name: "Share this page" });
    expect(group).toBe(container.firstElementChild);
    expect(names(group)).toEqual(["Copy link", "Send by email"]);
    await expectNoA11yViolations(container);
  });

  it("copies the page's address without its query, and says so", async () => {
    const onShare = vi.fn();
    render(<ShareActions onShare={onShare} />);
    await user.click(button("Copy link"));
    expect(await clipboard()).toBe("http://localhost:3000/guides/tides");
    await waitFor(() => expect(said()).toBe("Link copied"));
    expect(onShare.mock.calls).toEqual([["copy"]]);
  });

  it("says that nothing was copied, and calls nobody", async () => {
    const onShare = vi.fn();
    render(<ShareActions onShare={onShare} labels={{ notCopied: "That didn't work" }} />);
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("no"));
    await user.click(button("Copy link"));
    await waitFor(() => expect(said()).toBe("That didn't work"));
    expect(onShare).not.toHaveBeenCalled();
  });

  it("prefers the address that the page says it has", async () => {
    document.head.insertAdjacentHTML("beforeend", `<link rel="canonical" href="${url}">`);
    render(<ShareActions />);
    await user.click(button("Copy link"));
    expect(await clipboard()).toBe(url);
  });

  it.each([
    [`${url}?utm_source=mail&utm_medium=x&fbclid=1&page=2`, `${url}?page=2`],
    [`${url}?UTM_Source=mail`, url],
    [`${url}?q=sea+%26+sky&empty=&flag#low-water`, `${url}?q=sea+%26+sky&empty=&flag#low-water`],
    [`${url}?my_utm_source=1&gclid2=3`, `${url}?my_utm_source=1&gclid2=3`],
    ["/guides/wind?gclid=3#gusts", "http://localhost:3000/guides/wind#gusts"],
    ["#low-water", "http://localhost:3000/guides/tides?page=2#low-water"],
    ["https://", "http://localhost:3000/guides/tides"],
  ])("passes %s on as %s", async (given, expected) => {
    render(<ShareActions url={given} />);
    await user.click(button("Copy link"));
    expect(await clipboard()).toBe(expected);
  });

  it("writes an email in which nothing of the title or the text is lost", () => {
    const text = "Read this before Sunday.\nIt has 50% & more #tips?";
    const { rerender } = render(<ShareActions url={url} title={title} text={text} />);
    let { href } = link("Send by email");
    expect(href).toMatch(/^mailto:\?subject=/);
    expect(mail(href).get("subject")).toBe(title);
    expect(mail(href).get("body")).toBe(`${text.replace("\n", "\r\n")}\r\n\r\n${url}`);
    expect([...mail(href).keys()]).toEqual(["subject", "body"]);

    // A title over two lines, cut in the middle of an emoji.
    rerender(<ShareActions url={url} title={"Low\n water \ud83c"} />);
    ({ href } = link("Send by email"));
    expect(mail(href).get("subject")).toBe("Low water");
    expect(mail(href).get("body")).toBe(url);

    rerender(<ShareActions url={url} title="" />);
    expect([...mail(link("Send by email").href).keys()]).toEqual(["body"]);
  });

  it("takes title and address anew when a link is pressed", async () => {
    const onShare = vi.fn();
    render(<ShareActions onShare={onShare} />);
    const email = link("Send by email");
    expect(mail(email.href).get("subject")).toBe("Tides – Kelpworth");
    document.title = "Wind – Kelpworth";
    window.history.replaceState(null, "", "/guides/wind");
    // jsdom goes nowhere, and says so.
    window.addEventListener("click", (event) => event.preventDefault(), { once: true });
    await user.click(email);
    expect(mail(email.href).get("subject")).toBe("Wind – Kelpworth");
    expect(mail(email.href).get("body")).toBe("http://localhost:3000/guides/wind");
    expect(onShare.mock.calls).toEqual([["email"]]);
  });

  it("offers the sheet or the copy, by the pointer, where there is a sheet", () => {
    sheet();
    const { container, rerender } = render(<ShareActions />);
    expect(actions(container)).toEqual(["device", "copy", "email"]);
    expect(button("Share")).toHaveClass("not-pointer-coarse:hidden");
    expect(button("Copy link")).toHaveClass("pointer-coarse:hidden");
    // Alone, each stands under every pointer.
    rerender(<ShareActions actions={["copy"]} />);
    expect(button("Copy link")).not.toHaveClass("pointer-coarse:hidden");
    rerender(<ShareActions actions={["device"]} />);
    expect(button("Share")).not.toHaveClass("not-pointer-coarse:hidden");
  });

  it("hands the sheet the address, the title and the text", async () => {
    const share = sheet();
    const onShare = vi.fn();
    render(<ShareActions url={`${url}?utm_id=1`} title={title} text="Good." onShare={onShare} />);
    await user.click(button("Share"));
    expect(share.mock.calls).toEqual([[{ url, title, text: "Good." }]]);
    await waitFor(() => expect(onShare.mock.calls).toEqual([["device"]]));
  });

  it.each(["AbortError", "InvalidStateError"])(
    "says nothing when the sheet was closed or is open already (%s)",
    async (name) => {
      const share = sheet(refuse(name));
      const onShare = vi.fn();
      const { container } = render(<ShareActions onShare={onShare} />);
      await user.click(button("Share"));
      expect(share).toHaveBeenCalledWith({
        url: "http://localhost:3000/guides/tides",
        title: "Tides – Kelpworth",
      });
      await act(async () => {});
      expect(await clipboard()).toBe("from before");
      expect(onShare).not.toHaveBeenCalled();
      expect(container.querySelector(".lucide-check, .lucide-x")).toBeNull();
    },
  );

  it("copies where the sheet is refused, as in a frame", async () => {
    sheet(refuse("NotAllowedError"));
    const onShare = vi.fn();
    render(<ShareActions url={url} onShare={onShare} />);
    await user.click(button("Share"));
    await waitFor(() => expect(said()).toBe("Link copied"));
    expect(await clipboard()).toBe(url);
    expect(button("Share").querySelector(".lucide-check")).toBeInTheDocument();
    expect(onShare.mock.calls).toEqual([["copy"]]);
  });

  it("works without a sheet too, when the sheet is all that was asked for", async () => {
    render(<ShareActions url={url} actions={["device"]} show="text" />);
    await user.click(button("Share"));
    expect(await clipboard()).toBe(url);
    await waitFor(() => expect(button("Share").querySelector(".lucide-check")).toBeTruthy());
    expect(button("Share")).toHaveTextContent("Share");

    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("no"));
    await user.click(button("Share"));
    await waitFor(() => expect(button("Share").querySelector(".lucide-x")).toBeTruthy());
    await waitFor(() => expect(said()).toBe("Not copied"));
  });

  it("opens a service of your own in a new tab, and says so", async () => {
    const onShare = vi.fn();
    const { container, rerender } = render(
      <ShareActions url={url} title={title} actions={["copy", harbour]} onShare={onShare} />,
    );
    const name = "Share on Harbour Social (opens in a new tab)";
    let service = link(name);
    expect(new URL(service.href).searchParams.get("link")).toBe(url);
    expect(new URL(service.href).searchParams.get("text")).toBe(title);
    expect(service).toHaveAttribute("target", "_blank");
    expect(service).toHaveAttribute("rel", "noopener");
    await user.click(service);
    expect(onShare.mock.calls).toEqual([["harbour"]]);

    rerender(
      <ShareActions url={url} actions={[harbour]} show="text" labels={{ newTab: "neuer Tab" }} />,
    );
    service = link(/Harbour Social.*neuer Tab/);
    expect(service).toHaveAttribute("target", "_blank");
    await expectNoA11yViolations(container);

    // An app on the same computer opens no tab.
    const app: ShareService = { ...harbour, href: (address) => `harbour:new?${address}` };
    rerender(<ShareActions url={url} actions={[app]} />);
    expect(link("Share on Harbour Social")).not.toHaveAttribute("target");
  });

  it.each(["icons", "text"] as const)(
    "leads to no address that runs a script, as %s",
    async (show) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const onShare = vi.fn();
      const next = { address: "javascript:void 0" };
      const own: ShareService = { ...harbour, href: () => next.address };
      const { rerender } = render(
        <ShareActions url={url} actions={[own]} {...{ show, onShare }} />,
      );
      const service = () => screen.getByRole("link", { name: /Harbour Social/ });
      expect(service()).not.toHaveAttribute("href");
      expect(service()).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(service());
      expect(service()).not.toHaveAttribute("href");

      // It asks for the address again at the press.
      next.address = "#fine";
      rerender(<ShareActions url={`${url}?b`} actions={[own]} {...{ show, onShare }} />);
      expect(service()).toHaveAttribute("href", "#fine");
      next.address = " javascript:void 0";
      expect(fireEvent.click(service())).toBe(false);
      expect(service()).toHaveAttribute("href", "#fine");
      expect(onShare).not.toHaveBeenCalled();
    },
  );

  it("prints the page, and is busy until it is ready", async () => {
    const seen: (string | null)[] = [];
    vi.spyOn(navigator, "vendor", "get").mockReturnValue("Google Inc.");
    vi.stubGlobal("print", () => {
      seen.push(document.body.getAttribute("data-glowyx-print"));
      act(() => void window.dispatchEvent(new Event("afterprint")));
    });
    const onShare = vi.fn();
    render(<ShareActions actions={["print"]} onShare={onShare} />);
    await user.click(button("Print"));
    await waitFor(() => expect(onShare.mock.calls).toEqual([["print"]]));
    expect(seen).toEqual(["area"]);
    await waitFor(() => expect(button("Print")).not.toHaveAttribute("aria-busy"));
    expect(document.body).not.toHaveAttribute("data-glowyx-print");
  });

  it("puts the words beside the icons", async () => {
    sheet();
    const { container } = render(
      <ShareActions
        url={url}
        layout="column"
        show="text"
        size="md"
        actions={["device", "copy", "email", "print", harbour]}
        labels={{ group: "Weitersagen", email: "Per E-Mail senden" }}
      />,
    );
    const group = screen.getByRole("group", { name: "Weitersagen" });
    expect(group).toHaveAttribute("data-layout", "column");
    expect(group).toHaveAttribute("data-size", "md");
    expect(link("Per E-Mail senden")).toHaveTextContent("Per E-Mail senden");
    expect(button("Print")).toHaveTextContent("Print");
    await expectNoA11yViolations(container);
  });

  it("leaves a press alone that you have stopped", async () => {
    const share = sheet();
    const stop = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const onShare = vi.fn();
    render(
      <ShareActions onShare={onShare}>
        <ShareAction action="copy" onClick={stop} />
        <ShareAction action="device" onClick={stop} />
        <ShareAction action="email" onClick={stop} />
      </ShareActions>,
    );
    await user.click(button("Copy link"));
    await user.click(button("Share"));
    await user.click(link("Send by email"));
    expect(stop).toHaveBeenCalledTimes(3);
    expect(share).not.toHaveBeenCalled();
    expect(await clipboard()).toBe("from before");
    expect(onShare).not.toHaveBeenCalled();
  });

  it("takes actions in an arrangement of your own", () => {
    const refs = [createRef<HTMLElement>(), createRef<HTMLElement>(), createRef<HTMLElement>()];
    const { container } = render(
      <ShareActions url={url} actions={["print"]} className="gap-4" id="share">
        <ShareAction ref={refs[0]} action="email" className="order-last" />
        <hr />
        <ShareAction ref={refs[1]} action="copy" id="copy" />
        <ShareAction ref={refs[2]} action="device" title="Pass it on" />
      </ShareActions>,
    );
    expect(actions(container)).toEqual(["email", "copy", "device"]);
    expect(refs.map((ref) => ref.current?.dataset.action)).toEqual(["email", "copy", "device"]);
    expect(refs[0]?.current).toHaveClass("order-last");
    expect(refs[1]?.current).toHaveAttribute("id", "copy");
    expect(refs[2]?.current).toHaveAttribute("title", "Pass it on");
    expect(container.firstElementChild).toHaveClass("gap-4");
    expect(container.firstElementChild).toHaveAttribute("id", "share");
  });

  it("says where an action belongs", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ShareAction action="copy" />)).toThrow("belongs inside <ShareActions>");
  });

  it("gives a server's page the links it can know, and wakes up without a word", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const tree = (
      <main>
        <ShareActions url={`${url}?utm_source=mail`} title={title} actions={["email", harbour]} />
        <ShareActions show="text" />
      </main>
    );
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(tree);
    const [first, second] = container.querySelectorAll("[data-slot=share-actions]");
    if (!first || !second) throw new Error("There are two groups");
    const [email, service] = first.querySelectorAll("a");
    expect(mail(email?.href ?? "").get("body")).toBe(url);
    expect(new URL(service?.href ?? "").searchParams.get("link")).toBe(url);
    // Whether there is a sheet, only the browser knows. Until then the style sheet chooses.
    expect(actions(second)).toEqual(["device", "copy", "email"]);
    expect(second.querySelector("[data-action=device]")).toHaveClass("not-pointer-coarse:hidden");
    expect(second.querySelector("[data-action=copy]")).toHaveClass("pointer-coarse:hidden");
    expect(second.querySelector("a")).not.toHaveAttribute("href");

    const root = await act(async () => hydrateRoot(container, tree));
    expect(actions(second)).toEqual(["copy", "email"]);
    expect(second.querySelector("[data-action=copy]")).not.toHaveClass("pointer-coarse:hidden");
    expect(mail(second.querySelector("a")?.href ?? "").get("subject")).toBe("Tides – Kelpworth");
    expect(console.error).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
  });
});

describe("ShareMenu", () => {
  const rows = async () => {
    await screen.findByRole("menu");
    return screen.getAllByRole("menuitem").map((row) => row.textContent);
  };

  it("opens from one button, with a word on every row", async () => {
    sheet();
    render(<ShareMenu actions={["device", "copy", "email", harbour, "print"]} />);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    await user.click(button("Share this page"));
    expect(await rows()).toEqual([
      "More ways to share",
      "Copy link",
      "Send by email",
      "Share on Harbour Social\u00a0(opens in a new tab)",
      "Print",
    ]);
    expect(screen.getByRole("menuitem", { name: /Harbour/ })).toHaveAttribute("target", "_blank");
    await expectNoA11yViolations(screen.getByRole("menu"));
  });

  it("leaves out the sheet where there is none", async () => {
    render(<ShareMenu show="text" />);
    await user.click(button("Share"));
    expect(await rows()).toEqual(["Copy link", "Send by email"]);
  });

  it("copies by the keys, closes, and says so where it was opened", async () => {
    const onShare = vi.fn();
    render(<ShareMenu url={url} onShare={onShare} />);
    const trigger = button("Share this page");
    act(() => trigger.focus());
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Copy link" })).toHaveFocus());
    await user.keyboard("{Enter}");
    expect(await clipboard()).toBe(url);
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    await waitFor(() => expect(trigger.querySelector(".lucide-check")).toBeInTheDocument());
    await waitFor(() => expect(said()).toBe("Link copied"));
    expect(trigger).toHaveFocus();
    expect(onShare.mock.calls).toEqual([["copy"]]);
  });

  it("opens the sheet from its row", async () => {
    const share = sheet();
    render(<ShareMenu url={url} title={title} />);
    await user.click(button("Share this page"));
    await user.click(await screen.findByRole("menuitem", { name: "More ways to share" }));
    expect(share.mock.calls).toEqual([[{ url, title }]]);
  });
});

let last: ReturnType<typeof useShare>;
function Probe(props: ShareContent) {
  last = useShare(props);
  return <p>{last.canShare ? "sheet" : last.status}</p>;
}

describe("useShare", () => {
  it("shares what it is given at the call before what it has", async () => {
    const share = sheet();
    render(<Probe url={url} title={title} text="Good." />);
    expect(screen.getByText("sheet")).toBeInTheDocument();
    await expect(last.share({ url: `${url}#ebb`, title: "Ebb" })).resolves.toBe("shared");
    expect(share.mock.calls).toEqual([[{ url: `${url}#ebb`, title: "Ebb", text: "Good." }]]);
  });

  it("tells how it went, and never rejects", async () => {
    render(<Probe url={url} />);
    let outcome: unknown;
    await act(async () => {
      outcome = await last.share();
    });
    expect(outcome).toBe("copied");
    expect(last.copied).toBe(true);
    expect(await clipboard()).toBe(url);
    await act(async () => {
      outcome = await last.copy({ url: "/guides/wind" });
    });
    expect(outcome).toBe(true);
    expect(await clipboard()).toBe("http://localhost:3000/guides/wind");
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("no"));
    await act(async () => {
      outcome = await last.share();
    });
    expect(outcome).toBe("failed");
    expect(last.status).toBe("failed");
    expect(last.copied).toBe(false);
  });

  it("knows no sheet on a server", () => {
    sheet();
    expect(renderToString(<Probe />)).toBe("<p>idle</p>");
  });
});
