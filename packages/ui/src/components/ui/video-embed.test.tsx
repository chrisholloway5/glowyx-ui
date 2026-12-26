import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { VideoEmbed } from "./video-embed.js";

const src = "https://videos.example.com/embed/42";
const frame = () => document.querySelector("iframe");
const button = () => screen.getByRole("button");

afterEach(() => vi.restoreAllMocks());

it("asks nothing of the other site before the press", () => {
  const { container } = render(<VideoEmbed src={src} title="How a lock works" />);
  expect(frame()).toBeNull();
  // Only the link knows the address: no picture, no script, no hint to connect.
  for (const element of container.querySelectorAll("[src],[srcset],[style*=url]")) {
    expect(element.outerHTML).not.toContain("example.com");
  }
  expect(button()).toHaveAccessibleName("Play video: How a lock works");
  expect(button()).toHaveAccessibleDescription("Playing loads content from videos.example.com");
});

it("puts the frame in on a press, and the focus in the frame", async () => {
  render(
    <VideoEmbed src={`${src}?start=5#t`} title="How a lock works" duration={247} locale="en" />,
  );
  expect(button()).toHaveAccessibleName("Play video: How a lock works, 4 minutes 7 seconds");
  await userEvent.click(button());
  expect(frame()).toHaveAttribute("src", `${src}?start=5&autoplay=1#t`);
  expect(frame()).toHaveAttribute("title", "How a lock works");
  expect(frame()).toHaveAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  expect(frame()).toHaveFocus();
  expect(screen.queryByRole("button")).toBeNull();
});

it.each(["{Enter}", " "])("is pressed by the key %j", async (key) => {
  render(<VideoEmbed src={src} title="How a lock works" />);
  await userEvent.tab();
  expect(button()).toHaveFocus();
  await userEvent.keyboard(key);
  expect(frame()).toBeInTheDocument();
});

it("leaves a press with ctrl to the browser", () => {
  render(<VideoEmbed src={src} href="https://videos.example.com/watch/42" title="A lock" />);
  expect(button()).toHaveAttribute("href", "https://videos.example.com/watch/42");
  // jsdom can't open a tab, and says so when nobody has stopped it.
  button().addEventListener("click", (event) => {
    expect(event.defaultPrevented).toBe(false);
    event.preventDefault();
  });
  const root = document.body;
  fireEvent.click(button(), { ctrlKey: true });
  expect(root.querySelector("iframe")).toBeNull();
});

it("is a link without a script", () => {
  const html = renderToString(<VideoEmbed src={src} title="How a lock works" />);
  expect(html).toContain(`href="${src}"`);
  expect(html).not.toContain('role="button"');
  expect(html).not.toContain("<iframe");
});

it("goes back to the poster when the address changes, also when the old one returns", async () => {
  const { rerender } = render(<VideoEmbed src={src} title="One" />);
  await userEvent.click(button());
  rerender(<VideoEmbed src={`${src}0`} title="Two" />);
  expect(frame()).toBeNull();
  rerender(<VideoEmbed src={src} title="One" />);
  expect(frame()).toBeNull();
  expect(button()).toHaveAccessibleName("Play video: One");
});

it.each(["javascript:alert(1)", "data:text/html,hello", "ftp://example.com/a"])(
  "refuses %s, with a warning",
  (address) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(<VideoEmbed src={address} title="A lock" />);
    expect(container.querySelector("a,button,iframe")).toBeNull();
    expect(container.innerHTML).not.toContain(address);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("http or https"));
  },
);

it("takes a press as the agreement, once", async () => {
  const onAllow = vi.fn();
  const embed = (allowed: boolean) => (
    <VideoEmbed src={src} title="A lock" allowed={allowed} onAllow={onAllow} />
  );
  const { rerender } = render(embed(false));
  await userEvent.click(button());
  expect(onAllow).toHaveBeenCalledTimes(1);
  expect(frame()).toBeInTheDocument();
  // The app notes it, and the frame that plays stays the same one.
  const before = frame();
  rerender(embed(true));
  expect(frame()).toBe(before);
  // Whoever takes it back doesn't want the frame either.
  rerender(embed(false));
  expect(frame()).toBeNull();
});

it("has no notice once it is allowed, and still waits for the press", async () => {
  const onAllow = vi.fn();
  render(<VideoEmbed src={src} title="A lock" allowed onAllow={onAllow} />);
  expect(button()).not.toHaveAccessibleDescription();
  expect(frame()).toBeNull();
  await userEvent.click(button());
  expect(onAllow).not.toHaveBeenCalled();
});

it("has another notice, or none, and none for the own site", () => {
  const { rerender } = render(
    <VideoEmbed
      src={src}
      title="A lock"
      notice={
        <>
          See our <a href="/privacy">privacy page</a>
        </>
      }
    />,
  );
  expect(button()).toHaveAccessibleDescription("See our privacy page");
  // Beside the button and not in it, so that it can be reached.
  expect(button()).not.toContainElement(screen.getByRole("link", { name: "privacy page" }));
  rerender(<VideoEmbed src={src} title="A lock" notice={false} />);
  expect(button()).not.toHaveAccessibleDescription();
  rerender(<VideoEmbed src="/films/lock" title="A lock" />);
  expect(button()).not.toHaveAccessibleDescription();
});

it("speaks of a map, adds nothing to its address, and takes other words", async () => {
  const { rerender } = render(<VideoEmbed kind="map" src={src} title="The museum" />);
  expect(button()).toHaveAccessibleName("Show map: The museum");
  expect(button()).toHaveAccessibleDescription(
    "Showing this loads content from videos.example.com",
  );
  await userEvent.click(button());
  expect(frame()).toHaveAttribute("src", src);
  rerender(
    <VideoEmbed
      kind="other"
      src={`${src}/form`}
      title="Anmeldung"
      labels={{
        button: (title) => `Formular zeigen: ${title}`,
        mark: () => "Formular zeigen",
        notice: (host) => `Lädt Inhalte von ${host}`,
      }}
    />,
  );
  expect(button()).toHaveAccessibleName("Formular zeigen: Anmeldung");
  expect(button()).toHaveAccessibleDescription("Lädt Inhalte von videos.example.com");
  expect(screen.getByText("Formular zeigen")).toBeInTheDocument();
});

it("keeps the host in one piece in a notice that runs from right to left", () => {
  const labels = { notice: (host: string) => `התוכן נטען מ-${host}` };
  render(<VideoEmbed src={src} title="A lock" labels={labels} />);
  expect(screen.getByText(/התוכן/).textContent).toBe("התוכן נטען מ-\u2066videos.example.com\u2069");
});

it("hides what is under the frame only when that has loaded", async () => {
  const ref = createRef<HTMLElement>();
  render(
    <VideoEmbed ref={ref} id="film" className="mt-4" src={src} title="A lock" poster="/a.jpg" />,
  );
  await userEvent.click(button());
  expect(ref.current).not.toHaveAttribute("data-loaded");
  fireEvent.load(frame() as HTMLIFrameElement);
  expect(ref.current).toHaveAttribute("data-loaded");
  expect(ref.current).toHaveClass("mt-4");
  expect(ref.current).toHaveAttribute("id", "film");
});
