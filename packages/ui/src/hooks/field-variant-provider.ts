"use client";

import { createContext, createElement, type ReactElement, type ReactNode } from "react";
import type { FieldVariant } from "../lib/field-variants.js";

// As a prop, because build-css.test.ts takes the word alone for the class.
const standard: { variant: FieldVariant } = { variant: "outline" };

/** The look of the controls below, unless one has a `variant` of its own. */
export const FieldVariantContext = createContext(standard.variant);

export interface FieldVariantProviderProps {
  /** The look of every Input, Textarea, Select, Combobox and Number Field inside. */
  variant: FieldVariant;
  children?: ReactNode | undefined;
}

/**
 * Gives all the fields of a form, a toolbar or a table one look. It draws nothing itself. A server
 * component can render it, but not the context's own Provider.
 */
export function FieldVariantProvider({
  variant,
  children,
}: FieldVariantProviderProps): ReactElement {
  return createElement(FieldVariantContext.Provider, { value: variant }, children);
}
