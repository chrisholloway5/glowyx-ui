// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { HeroPictureFull } from "./hero-picture-full";
import * as data from "./hero-picture-full-data";

afterEach(cleanup);

testSectionContract(HeroPictureFull, {
  level: 1,
  looks: [
    { align: "center" },
    { align: "end", tone: "dark" },
    { look: "inset" },
    { underHeader: true },
  ],
  optional: {
    eyebrow: null,
    description: null,
    action: null,
    more: null,
    credit: null,
    picture: null,
  },
  data,
});

it("tells what is in the picture, and lays nothing over it that is read", () => {
  // biome-ignore lint/performance/noImgElement: what somebody puts there who has no Next.js
  render(<HeroPictureFull picture={<img src="/quay.webp" alt="Boats at the old quay" />} />);
  expect(screen.getAllByRole("img")).toHaveLength(1);
  expect(screen.getByRole("img", { name: "Boats at the old quay" })).toBeTruthy();
});

it("points down to a place on the page, and onward to another page", () => {
  const { rerender } = render(<HeroPictureFull more={{ label: "Read on", href: "#read" }} />);
  const arrow = () => screen.getByRole("link", { name: "Read on" }).querySelector("svg");
  expect(arrow()?.classList.contains("lucide-arrow-down")).toBe(true);
  rerender(<HeroPictureFull more={{ label: "Read on", href: "/read" }} />);
  expect(arrow()?.classList.contains("lucide-arrow-right")).toBe(true);
});
