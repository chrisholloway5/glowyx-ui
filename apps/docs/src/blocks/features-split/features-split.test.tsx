// @vitest-environment jsdom
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FeaturesSplit } from "./features-split";
import * as data from "./features-split-data";

afterEach(cleanup);

testSectionContract(FeaturesSplit, {
  looks: [{ side: "start" }],
  optional: { eyebrow: null, description: null, points: [], action: null, secondAction: null },
  data,
});
