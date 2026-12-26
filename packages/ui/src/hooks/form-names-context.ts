"use client";

import { createContext } from "react";

/**
 * What a `Form` calls when it is submitted while none of its fields is wrong. A part that gives
 * numbers to its fields, as in "guests[1].name", does so anew then: at no other time can it be sure
 * that no error waits for a name. `null` outside a Form.
 */
export const FormNamesContext = createContext<Set<() => void> | null>(null);
