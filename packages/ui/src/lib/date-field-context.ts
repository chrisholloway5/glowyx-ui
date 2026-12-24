/**
 * What a date field tells the button in it that opens a calendar. Kept free of "use client" so any
 * module can import it.
 */
import { createContext } from "react";

/** Whether the field is out of use, by itself or with a Field around it. Only the field hears of that one. */
export const DateFieldDisabledContext = createContext(false);
