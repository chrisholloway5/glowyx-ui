// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Picture } from "./picture.tsx";

vi.mock("../generated/pictures", () => ({ pictures: { button: [null], dashboard: [1280, 360] } }));

const html = (node: React.ReactNode) => {
  const box = document.createElement("div");
  box.innerHTML = renderToStaticMarkup(node);
  return box;
};

it("shows the picture of the page's mode, with its size, when it comes near", () => {
  const images = html(<Picture id="button" className="rounded-xl" />).querySelectorAll("img");
  expect(Array.from(images, (image) => image.getAttribute("src"))).toEqual([
    "/pictures/button-light.webp",
    "/pictures/button-dark.webp",
  ]);
  const [light, dark] = images;
  expect(light?.classList.contains("dark:hidden")).toBe(true);
  expect(dark?.classList.contains("hidden")).toBe(true);
  for (const image of images) {
    expect(image.getAttribute("loading")).toBe("lazy");
    expect([image.width, image.height]).toEqual([640, 400]);
    // Beside the piece's name it says nothing new.
    expect(image.alt).toBe("");
    expect(image.className).toContain("rounded-xl");
  }
});

it("takes a template's picture by the width of its window", () => {
  const [image] = html(<Picture id="dashboard" width={360} />).querySelectorAll("img");
  expect(image?.getAttribute("src")).toBe("/pictures/dashboard-360-light.webp");
  expect([image?.width, image?.height]).toEqual([180, 370]);
});

it("keeps the place of a picture that isn't there", () => {
  const box = html(<Picture id="dashboard" width={768} className="rounded-xl" />);
  expect(box.querySelector("img")).toBeNull();
  const plate = box.firstElementChild as HTMLElement;
  expect(plate.getAttribute("aria-hidden")).toBe("true");
  expect(plate.style.getPropertyValue("--picture")).toBe("320 / 427");
  expect(plate.className).toContain("rounded-xl");
});
