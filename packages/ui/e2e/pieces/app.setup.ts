import { test } from "@playwright/test";
import { buildApp } from "./build.ts";

// The projects that show pieces depend on this one, so the app is built once for each run.
test("build the pieces' app", async () => {
  test.setTimeout(300_000);
  await buildApp();
});
