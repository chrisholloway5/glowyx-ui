import { formatDate } from "glowyx-ui";
import { type Note, notes } from "@/content/notes";
import { locale } from "@/content/words";

/** The newest first, in whichever order they were written down. */
export const newest: readonly Note[] = [...notes].sort((a, b) => b.date.localeCompare(a.date));

/** "November 8, 2026" */
export const dayOf = ({ date }: Note) => formatDate(date, { locale, dateStyle: "long" });
