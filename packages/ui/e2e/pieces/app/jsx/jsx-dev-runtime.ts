/** React's JSX runtime for the files that are examples: build.ts compiles those against this one. */
import type { ElementType, Key } from "react";
import * as runtime from "react/jsx-dev-runtime";
import { mark } from "./mark.ts";

type JsxDEV = (
  type: ElementType,
  props: Record<string, unknown>,
  key: Key | undefined,
  isStatic: boolean,
  source?: unknown,
  self?: unknown,
) => unknown;

const { jsxDEV: original, Fragment } = runtime as unknown as { jsxDEV: JsxDEV; Fragment: unknown };

export { Fragment };
export const jsxDEV: JsxDEV = (type, props, ...rest) => original(type, mark(type, props), ...rest);
