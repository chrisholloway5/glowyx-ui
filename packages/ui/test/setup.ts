import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { installObserverMocks, resetObserverMocks } from "./observers.js";

installObserverMocks();

// jsdom has no Web Animations API; Base UI asks elements for their animations.
Element.prototype.getAnimations ??= () => [];

afterEach(() => {
  cleanup();
  resetObserverMocks();
});
