// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { betweenTags } from "../../../../scripts/docs/html.ts";
import { MissingAddress } from "./missing-address.tsx";
import { closestPage } from "./search/closest.ts";
import { openSearch } from "./search/open.ts";

vi.mock("./search/closest.ts", () => ({ closestPage: vi.fn() }));
vi.mock("./search/open.ts", () => ({ openSearch: vi.fn() }));
const answer = vi.mocked(closestPage);

function at(path: string) {
  history.replaceState(null, "", path);
  return render(<MissingAddress />);
}

beforeEach(() => {
  answer.mockResolvedValue(undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("the address that has no page", () => {
  it("is unknown to the server, which has one file for all of them", () => {
    expect(betweenTags(renderToString(<MissingAddress />))).toBe("Nothing here");
  });

  it("is shown as people read it, without the site's own path", async () => {
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "/glowyx-ui");
    at("/glowyx-ui/docs/gr%C3%B6%C3%9Fe/");
    expect(screen.getByText("/docs/größe/")).toHaveProperty("dir", "ltr");
    await waitFor(() => expect(answer).toHaveBeenCalledWith("/docs/größe/"));
  });

  it("stands as it is when it can't be read", () => {
    at("/%E0%A4%A");
    expect(screen.getByText("/%E0%A4%A").tagName).toBe("CODE");
  });

  it("leads to the page it may have meant, which is read out", async () => {
    answer.mockResolvedValue({ title: "Menu", href: "/docs/components/menu/" });
    at("/docs/components/dropdown/");
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");
    await waitFor(() => expect(status.textContent).toBe("Did you mean Menu?"));
    expect(screen.getByRole("link", { name: "Menu" }).getAttribute("href")).toMatch(
      /^\/docs\/components\/menu/,
    );
  });

  it("says which page was meant before it offers the search", async () => {
    answer.mockResolvedValue({ title: "Menu", href: "/docs/components/menu/" });
    at("/docs/components/dropdown/");
    const link = await screen.findByRole("link", { name: "Menu" });
    const search = screen.getByRole("button", { name: /^Search for/ });
    expect(link.compareDocumentPosition(search)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("stands the piece that was meant in the light, for the mouse alone", async () => {
    answer.mockResolvedValue({
      title: "Menu",
      href: "/docs/components/menu/",
      picture: { id: "menu" },
    });
    const { container } = at("/docs/components/dropdown/");
    expect(container.querySelector("img")).toBeNull();
    await screen.findByRole("link", { name: "Menu" });
    const sources = [...container.querySelectorAll("img")].map((image) =>
      image.getAttribute("src"),
    );
    expect(sources).toEqual(["/pictures/menu-light.webp", "/pictures/menu-dark.webp"]);
    // Its name stands below it: once is enough for a keyboard and for a screen reader.
    expect(container.querySelector("[data-empty-stage] a")?.getAttribute("tabindex")).toBe("-1");
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("cuts long words for the button, and searches for all of them", async () => {
    at(`/docs/${"a-page-that-somebody-linked-to-".repeat(3)}/`);
    await userEvent.click(
      screen.getByRole("button", { name: "Search for “a page that somebody linked to…”" }),
    );
    expect(vi.mocked(openSearch).mock.lastCall?.[0]).toMatch(/linked to$/);
  });

  it("says nothing more when the names can't be fetched", async () => {
    const failed = Promise.reject(new Error("offline"));
    answer.mockReturnValue(failed);
    at("/docs/components/dropdown/");
    await failed.catch(() => {});
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("can be searched for, in words", async () => {
    at("/docs/components/DropdownMenu.html");
    await userEvent.click(screen.getByRole("button", { name: "Search for “dropdown menu”" }));
    expect(openSearch).toHaveBeenCalledWith("dropdown menu");
  });

  it("offers no search where it holds no word", () => {
    at("/docs/components/");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
