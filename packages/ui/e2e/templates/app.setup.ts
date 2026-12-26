import { test } from "@playwright/test";
import { buildProbes } from "./page.ts";

test("build what the checks ask a page", buildProbes);
