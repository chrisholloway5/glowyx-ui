// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { typefaces } from "./typefaces";
import { YourWords } from "./your-words";

const loadFace = vi.hoisted(() => vi.fn<(id: string) => Promise<void>>());
vi.mock("../fonts/load-face", () => ({ loadFace }));

afterEach(cleanup);

const field = () => screen.getByRole("textbox", { name: "Your words" });
const lines = () => screen.getAllByRole("listitem");

it("shows what is typed in four typefaces, and takes it along to their pages", () => {
  loadFace.mockResolvedValue();
  render(<YourWords fonts={typefaces} />);
  expect(lines()).toHaveLength(4);
  expect(screen.getByRole("link", { name: "Fraunces" }).getAttribute("href")).toMatch(
    /\/font-fraunces\/?$/,
  );
  fireEvent.change(field(), { target: { value: "Tea & cake" } });
  for (const line of lines()) expect(line.textContent).toMatch(/^Tea & cake/);
  expect(screen.getByRole("link", { name: "Fraunces" }).getAttribute("href")).toMatch(
    /text=Tea%20%26%20cake$/,
  );
});

it("goes back to its own words when the field is empty", () => {
  loadFace.mockResolvedValue();
  render(<YourWords fonts={typefaces} />);
  fireEvent.change(field(), { target: { value: "  " } });
  for (const line of lines()) expect(line.textContent).toMatch(/^Reorder before Friday/);
});

it("says which signs a typeface doesn't have", () => {
  loadFace.mockResolvedValue();
  render(<YourWords fonts={typefaces.map((font) => ({ ...font, signs: "1w-2k" }))} />);
  fireEvent.change(field(), { target: { value: "Tea 茶" } });
  expect(screen.getAllByText(/has no 茶/)).toHaveLength(4);
});

it("says when a font can't be had, and shows the words all the same", async () => {
  loadFace.mockRejectedValue(new Error("offline"));
  render(<YourWords fonts={typefaces} />);
  expect(await screen.findAllByText(/couldn't be loaded/)).toHaveLength(4);
  expect(lines()[0]?.textContent).toMatch(/^Reorder before Friday/);
});
