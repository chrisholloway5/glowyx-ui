import type { Article } from "../lib/article";
import { carry } from "./shelves/carry";
import { dry } from "./shelves/dry";
import { mend } from "./shelves/mend";
import { sweep } from "./shelves/sweep";
import { wash } from "./shelves/wash";

/**
 * Everything we sell, wall by wall. It is read when the site is built. With a shop system, ask it here and turn each
 * answer into an Article: the pages, the filters, the search and the site map follow from this one list.
 */
export const articles: readonly Article[] = [...sweep, ...wash, ...dry, ...carry, ...mend];
