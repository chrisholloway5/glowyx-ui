import { test } from "@playwright/test";
import { serverTests } from "./account-area.server.ts";

test.describe("server", serverTests);
