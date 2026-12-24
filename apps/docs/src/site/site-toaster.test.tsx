// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type * as Site from "./site-toaster";

let path = "/";
vi.mock("next/navigation", () => ({ usePathname: () => path }));

let site: typeof Site;
/** Gives the file with the Toaster, each time that somebody asks for it. */
const load = vi.fn();
const toaster = { Toaster: () => <section aria-label="Notifications" /> };
const region = () => screen.queryByRole("region", { name: "Notifications" });

beforeEach(async () => {
  vi.resetModules();
  load.mockReset().mockResolvedValue(toaster);
  vi.doMock("./late-toaster", () => load());
  site = await import("./site-toaster");
});
afterEach(cleanup);

it("is no part of the page until its code has come", async () => {
  expect(renderToString(<site.SiteToaster />)).toBe("");
  expect(load).not.toHaveBeenCalled();
  render(<site.SiteToaster />);
  expect(region()).toBeNull();
  await waitFor(() => expect(region()).not.toBeNull());
});

it("asks again on the next page when its code couldn't be fetched", async () => {
  load.mockRejectedValueOnce(new Error("No network"));
  const { rerender } = render(<site.SiteToaster />);
  await waitFor(() => expect(load).toHaveBeenCalledOnce());
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(region()).toBeNull();
  path = "/docs/components/";
  rerender(<site.SiteToaster />);
  await waitFor(() => expect(region()).not.toBeNull());
});

it("leaves the toasts to a Toaster that a scene brings", async () => {
  const scene = (own: boolean) => (
    <>
      <site.SiteToaster />
      {own && <site.OwnToaster />}
    </>
  );
  const { rerender } = render(scene(false));
  await waitFor(() => expect(region()).not.toBeNull());
  rerender(scene(true));
  expect(region()).toBeNull();
  rerender(scene(false));
  expect(region()).not.toBeNull();
});
