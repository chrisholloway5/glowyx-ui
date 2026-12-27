"use client";

import { ObjectDiff } from "glowyx-ui";

const lamp = { sku: "lamp", amount: 1 };
const desk = { sku: "desk", amount: 1 };
const chair = { sku: "chair", amount: 2 };

export default function ObjectDiffListByKey() {
  return (
    <ObjectDiff
      view="tree"
      listKey="sku"
      before={{ lines: [lamp, desk, chair], token: "first" }}
      after={{ lines: [chair, lamp, { ...desk, amount: 3 }], token: "second" }}
      hidden={(path) => path.at(-1) === "token"}
      className="w-full max-w-lg"
    />
  );
}
