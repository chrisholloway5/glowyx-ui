/**
 * Weighs the finished docs site, by kind of page, and says what is over its limit:
 *   node scripts/docs/limits.ts apps/docs/out
 * What the build has put beside it for another address (other-addresses.ts) counts as the site's, page by page
 * and file by file, but each address has a gigabyte of its own.
 * Prints a table, and adds it to the summary of a run on GitHub. Exit 1 when something is over. From
 * 95% of a limit it warns. A kB is 1,000 bytes.
 */
import { appendFileSync, existsSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { hasPage, isDrawn, itemHref } from "../../apps/docs/src/content/kinds.ts";
import { blockFiles, loadLibrary } from "../items/library.ts";
import { fetchesData } from "./data-once.ts";
import { betweenTags, decoded, withoutScripts } from "./html.ts";
import { foldersBeside } from "./other-addresses.ts";

interface Limit {
  title: string;
  /** All the script that comes with the page, gzipped. */
  script: number;
  /**
   * Its HTML and the data that React wakes it up with, as they are and gzipped. Together, whether the data stands
   * in the HTML or the page fetches it (data-once.ts): a visitor waits for both.
   */
  html: number;
  gz: number;
  /**
   * What the ten lightest pages of the kind weigh on average: their script, their HTML, and React's data,
   * which a link to a page fetches in place of it. They have little but the site's own frame, so what
   * grows on every page shows here first. An average of all pages would rise with each heavy piece that
   * comes, and nobody could help it.
   */
  frame?: { script: number; html: number; data: number };
}

const kB = 1_000;
const MB = 1_000_000;

/**
 * What a page may weigh, by its kind: what the heaviest one weighs, and 5 to 10% of room. Script is
 * what a visitor waits for. Every page has 137 kB of Next.js and React and about 40 of our header,
 * and one in the docs 12 more for the sidebar. HTML travels gzipped, at a seventh of its size: about a
 * third of it is the class names of our components. As it is, it counts for the whole site. What the
 * site's own frame draws on every page weighs that much on each of them, which is why it has its looks
 * by name (apps/docs/src/site/looks.ts).
 */
export const limits = {
  drawn: {
    title: "Component",
    // Period Picker has calendars, a select, tabs and the charts of its examples. Button's page has 235 kB.
    script: 430 * kB,
    // Year Calendar draws three years, and each of their days has its class names.
    html: 1_000 * kB,
    // The curves and the tables of four Ridgeline Charts: numbers that differ hardly shrink.
    gz: 96 * kB,
    // Skeleton, Separator, Label.
    frame: { script: 242 * kB, html: 122 * kB, data: 48 * kB },
  },
  plain: {
    title: "Hook, theme, font",
    // Preset Field shows a form with a select, a number field and a segmented control.
    script: 318 * kB,
    // Preset Brand shows each of its eighteen colours on the same card, field, switches and buttons.
    html: 615 * kB,
    // The code of all the files that Use Data Table brings along.
    gz: 37 * kB,
    // Pairings of fonts, and small hooks.
    frame: { script: 230 * kB, html: 90 * kB, data: 37 * kB },
  },
  // The dashboard's lists: its files, each with a button to copy it, and all the pieces in it. Between a
  // version's merge and its release on npm, the page also marks what npm doesn't have yet. For 0.3.0 that was
  // 2.4 kB, and 0.3 gzipped.
  template: { title: "Section", script: 240 * kB, html: 134 * kB, gz: 22.7 * kB },
  alone: { title: "Section alone", script: 314 * kB, html: 166 * kB, gz: 23 * kB },
  // Its frame, each of its pages with a picture and its sections, and the names of all that it is made of. One
  // with eight pages has 160 kB of HTML.
  whole: { title: "Template", script: 240 * kB, html: 200 * kB, gz: 27 * kB },
  // Interface has 268 icons, and a category may have 300. Each is drawn in the HTML, and once more in
  // what React wakes up with: a kilobyte for one.
  icons: { title: "Icons", script: 315 * kB, html: 465 * kB, gz: 64 * kB },
  // Fonts has every typeface in its own letters. A list of 500 typefaces packs to a little more.
  list: { title: "List", script: 323 * kB, html: 420 * kB, gz: 46 * kB },
  // Getting Started has a dialog to try, and the steps for each way to begin.
  guide: { title: "Guide", script: 260 * kB, html: 240 * kB, gz: 35 * kB },
  // 0.2.0 names 585 changes: 73 kB of words, which stand in the HTML and in React's data. Words that differ
  // hardly shrink.
  changelog: { title: "Changelog", script: 232 * kB, html: 290 * kB, gz: 74 * kB },
  // Its fields, sliders and selects, the sums of its colours, and the pieces that wear them at once.
  tool: { title: "Theme maker", script: 423 * kB, html: 252 * kB, gz: 30 * kB },
  // As it goes live, with all its pictures and with what npm has, it is heavier than in a pull request.
  landing: { title: "Landing page", script: 232 * kB, html: 230 * kB, gz: 38 * kB },
} as const satisfies Readonly<Record<string, Limit>>;

export type PageKind = keyof typeof limits;

/**
 * Pages that need more than their kind has, by their address: what each may weigh, with a little room, and
 * what for. Its kind's limit stays as it is, or every page could grow by what one of them needs.
 */
export const exceptions: Readonly<
  Record<string, Partial<Pick<Limit, "script" | "html" | "gz">> & { why: string }>
> = {
  "/blocks/contact-project/": {
    script: 355 * kB,
    html: 230 * kB,
    gz: 28 * kB,
    why: "A whole enquiry: files to upload, chips, nine answers to choose from and what was left out. Half of its HTML is the class names of those controls.",
  },
  "/blocks/job-page/": {
    script: 385 * kB,
    html: 185 * kB,
    gz: 28 * kB,
    why: "A whole application under the job: files to upload, an address that is checked for slips, a list of what is missing and a draft that is kept. Its faces are drawn, 41 kB of HTML and React's data that photos don't need.",
  },
  "/blocks/case-study/": {
    html: 200 * kB,
    gz: 32 * kB,
    why: "Its five pictures and a face are drawn, in the HTML and once more in React's data: 78 kB, 10 of them gzipped, that photos don't need. Without them it is as light as others.",
  },
  "/blocks/form-create/": {
    script: 490 * kB,
    html: 240 * kB,
    why: "One long form with every kind of field in it: a calendar, times, prices, lists, pictures to upload, and rows that are added and moved. They all stand on the page from the start. Two thirds of its HTML is the class names of those fields.",
  },
  "/blocks/table-booking/": {
    script: 420 * kB,
    why: "A booking from the number of people to the entry in a calendar: days with a calendar to look further ahead, free times, and a form that is a sheet on a phone.",
  },
  "/blocks/food-menu/": {
    html: 202 * kB,
    why: "A whole menu of twenty dishes, all there without scripts, each with a button of its own. Gzipped it is as light as others.",
  },
  "/blocks/food-checkout/": {
    html: 175 * kB,
    why: "A whole order: where, when, a tip and how to pay, each with its fields, and what it comes to beside them. The sheet of a phone comes with the first press on a row, and the field for a tip of one's own with its chip.",
  },
  "/docs/blocks/food-order-tracking/": {
    html: 137 * kB,
    why: "It is made of 13 components and seven files, each with its link or its button to copy.",
  },
  "/docs/blocks/food-checkout/": {
    html: 151 * kB,
    gz: 24.3 * kB,
    why: "It is made of 22 components and ten files, each with its link or its button to copy, and up to 2.4 kB mark what npm doesn't have yet.",
  },
  "/blocks/hero-portfolio/": {
    gz: 24 * kB,
    why: "Four pictures and a portrait are drawn in place of photos, and React's data has them again: a fifth of what is sent.",
  },
  "/blocks/panel-trend/": {
    script: 380 * kB,
    why: "A chart as lines, areas or bars, with its axes, its marks and its table: 73 kB of script, and a list and buttons to choose what it shows.",
  },
  "/blocks/settings-page/": {
    script: 330 * kB,
    why: "Every kind of field that a setting may need: switches, choices, lists, numbers and, 15 kB of script by itself, times of the day.",
  },
  "/blocks/status-page/": {
    html: 235 * kB,
    why: "The last 90 days of three services, each day as a bar and as a row of the table for screen readers: 270 of both, all there without scripts. Most of it is the same class names again and again, so gzipped it is as light as others.",
  },
  "/blocks/shell-sidebar/": {
    script: 385 * kB,
    why: "The whole frame of an app: a sidebar and its drawer, menus for workspaces and the account, and a search over all pages. The list of notices comes with the first press on the bell.",
  },
  "/blocks/site-header-shop/": {
    script: 345 * kB,
    html: 270 * kB,
    gz: 27 * kB,
    why: "A search that answers while people type, a panel for each of seven departments, and all of them again in a sheet for a phone. The panels' 35 links are in the HTML for search engines, and their class names are a third of it, which gzip makes small. The pictures in the sheet are drawn, and lighter as photos.",
  },
  "/blocks/product-list/": {
    script: 455 * kB,
    html: 285 * kB,
    gz: 29.5 * kB,
    why: "A whole page of a shop: a dozen products, and filters by colour, size and price, beside them or in a drawer.",
  },
  "/blocks/product-reviews/": {
    script: 395 * kB,
    html: 225 * kB,
    gz: 26 * kB,
    why: "Reviews with photos that open large, filters, an order and a form. The photos are drawn here, 22 kB of script that yours don't need.",
  },
  "/blocks/contact-booking/": {
    script: 435 * kB,
    why: "A booking from the day to the entry in a calendar: days, times, all time zones to search in, a form and a menu of calendars.",
  },
  "/blocks/blog-archive/": {
    html: 265 * kB,
    gz: 25 * kB,
    why: "142 articles, each in a line of its own with its link, so that they are all there without scripts.",
  },
  "/blocks/blog-author/": {
    script: 335 * kB,
    gz: 26 * kB,
    why: "Portraits and pictures are drawn in place of photos, 21 kB of script that yours don't need, and React's data has every article again.",
  },
  "/blocks/blog-topic/": {
    script: 330 * kB,
    html: 180 * kB,
    gz: 26 * kB,
    why: "Twenty articles, each with who wrote it and when, and React's data has them again. Its pictures are drawn, 17 kB of script that photos don't need.",
  },
  "/blocks/product-page/": {
    script: 490 * kB,
    html: 178 * kB,
    why: "A whole product: pictures to swipe and to open large, colours and sizes, the day of delivery and a bar that stays. Its goods are drawn, 24 kB of script that photos don't need. The size guide comes with the first press.",
  },
  "/blocks/checkout-steps/": {
    script: 440 * kB,
    html: 193 * kB,
    gz: 26 * kB,
    why: "A whole checkout: who and where by the country's own fields, the ways of delivery and the order beside them. Its goods are drawn, 23 kB of script that photos don't need. The shops to collect from and the ways to pay come after the page.",
  },
  "/docs/blocks/checkout-steps/": {
    html: 137 * kB,
    why: "It is made of some twenty components and five files, each with its link or its button to copy.",
  },
  "/docs/blocks/bulk-change/": {
    html: 139 * kB,
    gz: 23.5 * kB,
    why: "Nine files, each with its button to copy, and three samples of what goes to your server: the picked records in parts, and all that match, counted before.",
  },
  "/blocks/cart-page/": {
    script: 345 * kB,
    why: "A whole cart: quantities, goods saved for later, a gift, a discount code and the sum. Its goods are drawn, 23 kB of script that photos don't need.",
  },
  "/blocks/order-confirmation/": {
    script: 390 * kB,
    why: "All that somebody wants to know after paying: whether it is paid, how it comes, a way into their calendar, the address, the sums and an account to keep. Its goods are drawn, 23 kB of script that photos don't need.",
  },
  "/blocks/order-tracking/": {
    script: 328 * kB,
    why: "The way of each parcel with its news, an address, and the form that finds an order. The address brings the card that can be chosen along, 12 kB.",
  },
  "/blocks/order-list/": {
    html: 202 * kB,
    why: "A page of orders, each with its state, its buttons and up to four things in it. Those are drawn here, and a photo has a line where a drawing has fifty.",
  },
  "/blocks/return-request/": {
    script: 415 * kB,
    why: "A whole return in steps: things and pieces to choose, a reason with pictures of it for each, what people want instead, the way back and the sum. Its goods are drawn, 23 kB of script that photos don't need.",
  },
  "/docs/blocks/return-request/": {
    html: 145 * kB,
    gz: 23.5 * kB,
    why: "It is made of seven files and the pieces of three steps, each with its link or its button to copy.",
  },
  "/blocks/two-step-setup/": {
    script: 380 * kB,
    why: "Three second steps in one: a QR code made in the page, a passkey, and a phone number with all countries to search in, then the recovery codes to copy, save and print.",
  },
  "/blocks/article-page/": {
    html: 280 * kB,
    gz: 44 * kB,
    why: "A whole article with its contents, notes that open in the text, a table and a button to copy at each heading, and React's data has all of it again. Its two pictures and two portraits are drawn, 40 kB that photos don't need.",
  },
  "/blocks/blog-magazine/": {
    html: 210 * kB,
    gz: 30 * kB,
    why: "The front page of a magazine. Its four pictures and two portraits are drawn, and React's data has them again, 60 kB in all that photos don't need.",
  },
  "/blocks/site-header-publication/": {
    html: 185 * kB,
    gz: 25 * kB,
    why: "Two headers, the large one and the slim bar that follows, a menu for a phone, and an article to scroll through below them.",
  },
  "/blocks/team-grid/": {
    html: 200 * kB,
    why: "Eight portraits are drawn in place of photos, 7 kB each, and React's data has them again. Your photos weigh nothing here.",
  },
  "/blocks/docs-page/": {
    script: 430 * kB,
    html: 280 * kB,
    gz: 32 * kB,
    why: "A whole page of a documentation: the list of all pages, a text with code and tables, and around it the header with its search and the footer, 69 kB of script.",
  },
  "/docs/blocks/docs-page/": {
    html: 140 * kB,
    why: "It is made of 16 components and seven files, each with its link or its button to copy.",
  },
  "/blocks/docs-home-page/": {
    script: 385 * kB,
    why: "The page itself is light. Around it stand the header of a documentation, with its search and its menus, and the footer.",
  },
  "/blocks/api-reference-page/": {
    script: 420 * kB,
    html: 1_350 * kB,
    gz: 85 * kB,
    why: "Nine calls of an interface, all there without scripts: each with its code in several languages and its answers, 58 pieces of code in all, and a button to copy each. Three quarters of its HTML are class names.",
  },
  "/docs/blocks/api-reference-page/": {
    html: 140 * kB,
    gz: 23 * kB,
    why: "It is made of 13 components and nine files, each with its link or its button to copy.",
  },
  "/blocks/site-header-docs/": {
    script: 330 * kB,
    why: "A search in a window of its own, a menu of versions, and the list of all pages for a phone.",
  },
  "/blocks/settings-shell/": {
    script: 335 * kB,
    why: "A whole settings area: its pages with a search, a form with a bar to save it, and the question before unsaved words are left.",
  },
  "/blocks/settings-account/": {
    script: 355 * kB,
    why: "Addresses with a menu each, a phone number with all countries to search in, and a question before what can't be taken back.",
  },
  "/blocks/settings-profile/": {
    script: 355 * kB,
    why: "A picture that is cut to size before it is sent, 36 kB of script, and links that can be put in another order.",
  },
  "/docs/blocks/settings-page/": {
    html: 137 * kB,
    why: "It is made of 21 components and seven files, each with its link or its button to copy.",
  },
  "/blocks/settings-members/": {
    script: 465 * kB,
    html: 236 * kB,
    why: "Everybody in a workspace in a table with a search, filters and pages, a role to choose and a menu in each row, a sheet for one person and a question before a change. The table is there without scripts, and two thirds of its HTML are the class names of those controls: gzipped it is as light as others.",
  },
  "/docs/blocks/settings-members/": {
    html: 143 * kB,
    gz: 24 * kB,
    why: "It is made of 20 components and eight files, each with its link or its button to copy.",
  },
  "/blocks/settings-notifications/": {
    html: 286 * kB,
    why: "A table of what can be told by which way, a box to tick in each cell, all there without scripts. Two thirds of it are class names, nearly 3 kB for each box: gzipped it is as light as others.",
  },
  "/blocks/settings-appearance/": {
    script: 352 * kB,
    why: "Cards, colours and switches, and below them three lists and a field for the time zone, with all zones of the world to search in.",
  },
  "/blocks/settings-assistant/": {
    script: 360 * kB,
    html: 192 * kB,
    why: "A model to search for and sentences to change in place, each with its small window, 60 kB of script, and nine choices that all stand on the page. Four fifths of its HTML are their class names: gzipped it is as light as others.",
  },
  "/blocks/settings-usage/": {
    script: 350 * kB,
    why: "What was used each day as a chart with its axes and its table, 73 kB of script, and two sums to type. The question before a new stop comes with the first one.",
  },
  "/docs/templates/shop/": {
    html: 215 * kB,
    why: "It has more pages and sections than the other sites, each of its pages with its picture, and says of each section that npm doesn't have yet that it is to be copied.",
  },
  "/docs/templates/account-area/": {
    html: 298 * kB,
    gz: 28.5 * kB,
    why: "It has 29 pages, three times as many as others, each with its picture, what it does and the names of its sections.",
  },
  "/docs/blocks/invite-accept/": {
    gz: 24 * kB,
    why: "Long advice on what a server has to check before it lets somebody in, with the code to begin with. Words that differ hardly shrink.",
  },
  "/docs/components/resource-scheduler/": {
    script: 470 * kB,
    why: "Four calendars with rows for people and rooms. Events are moved in them, and changed in a panel with its form.",
  },
  "/blocks/ai-chat/": {
    script: 460 * kB,
    html: 230 * kB,
    gz: 32 * kB,
    why: "A whole app: the list of chats, a conversation with sources, files, steps and code, and the box with its files and menus. Coloured code, the steps of a tool, the choice of a model and the form for a verdict come after the page.",
  },
  "/docs/blocks/ai-chat/": {
    html: 150 * kB,
    gz: 24 * kB,
    why: "It is made of 28 components and twelve files, each with its link or its button to copy. Four of the files are for what comes after the page.",
  },
  "/blocks/ai-documents/": {
    script: 420 * kB,
    html: 188 * kB,
    why: "Three things beside each other: files with their state, a conversation, and a page that is read with its passage marked. Coloured code comes with the first answer that has some.",
  },
  "/docs/blocks/ai-documents/": {
    html: 142 * kB,
    gz: 23 * kB,
    why: "It is made of 20 components and twelve files, each with its link or its button to copy.",
  },
  "/blocks/ai-projects/": {
    script: 348 * kB,
    why: "A list of projects and the page of each: menus, forms in dialogs, files to upload, chats to search and a notice with Undo.",
  },
  "/blocks/table-screen/": {
    script: 500 * kB,
    html: 490 * kB,
    gz: 27 * kB,
    why: "A whole screen for a long list: views, search, filters, pages, a file to take along and a bar for many rows at once. Four fifths of its HTML are the class names of 25 rows. The list of the columns, with its handles, comes when somebody is about to open it.",
  },
  "/docs/blocks/table-screen/": {
    html: 146 * kB,
    gz: 24 * kB,
    why: "It is made of 23 components and nine files, each with its link or its button to copy.",
  },
  "/blocks/table-beside/": {
    script: 470 * kB,
    html: 236 * kB,
    why: "A table with search, filters and pages, and a panel beside it that becomes a drawer on a phone. Its 25 rows are three quarters of its HTML. What draws a record comes with the first one that is opened.",
  },
  "/docs/blocks/record-page/": {
    html: 138 * kB,
    why: "It is made of many components and several files, each with its link or its button to copy, and its notes say what your server has to check.",
  },
  "/blocks/record-page/": {
    script: 360 * kB,
    why: "A record with its head, its tabs, its actions and forms for its facts. The chart, the table, the files and the history come with what stands in them.",
  },
  "/blocks/report-page/": {
    script: 390 * kB,
    html: 247 * kB,
    gz: 27 * kB,
    why: "A whole report to read and to print: charts, 62 kB of its script, and a table of the same numbers with each, which make half of its HTML.",
  },
  "/docs/components/checkout-parts/": {
    script: 450 * kB,
    why: "All steps of a checkout: contact, an address that is searched for, saved cards and the fields of a payment.",
  },
  "/docs/components/data-table/": {
    script: 460 * kB,
    why: "Its first example has all that goes with a table: search, filters, the order of the columns, actions and pages.",
  },
  "/docs/components/event-form/": {
    script: 440 * kB,
    why: "Two date pickers, the times of a day, all time zones, the editor of a repeat and a dialog.",
  },
  "/docs/components/rich-text-editor/": {
    script: 470 * kB,
    why: "The editor and the engine that it is built on: 118 kB in one file, which all its examples share and no other page has.",
  },
  "/docs/components/locator-map/": {
    gz: 104 * kB,
    why: "Two of its examples draw the coasts of the whole earth, 30 kB each.",
  },
  "/docs/components/usual-range-chart/": {
    gz: 140 * kB,
    why: "Three charts of a whole year: each of 365 days stands in up to five curves and in a row of the table for screen readers. Numbers that differ hardly shrink.",
  },
};

/** What is fetched later, gzipped: each file, or all of them together. */
const later: readonly { title: string; files: RegExp; most: number; together?: true }[] = [
  {
    title: "Search: all names",
    files: /^search\/(?!texts|parts)[^/]+\.json$/,
    most: 100 * kB,
    together: true,
  },
  // About 32 bytes for each piece and page: the one sentence that says what it is.
  { title: "Search: sentences", files: /^search\/texts\.json$/, most: 70 * kB },
  // About 120 bytes for each piece.
  { title: "Search: props and headings", files: /^search\/parts\.json$/, most: 105 * kB },
  // Ten thousand icons have 90 kB of names and 235 kB of tags, which come after the names.
  { title: "Icons: names, tags", files: /^icons\/[^/]+\.json$/, most: 250 * kB },
  // A window shows some of one or two categories, and what a search finds may be of many.
  {
    title: "Icons of a category in one style",
    files: /^icons\/[^/]+\/[^/]+\.json$/,
    most: 40 * kB,
  },
  { title: "Code of a piece", files: /^code\/.+\/.+\.json$/, most: 60 * kB },
];

/**
 * For one address: GitHub Pages takes 1 GB, and its deploy gives up after ten minutes. With 834 MB that took
 * 5 to 27 seconds. It had come to 913, and has 746 since a page fetches its data instead of holding it as well
 * (data-once.ts). A drawn piece adds 0.4. A second address (docs/addresses.md) is for later.
 *
 * The fonts are more than 500 typefaces, each in all its scripts. What a page of a live template may weigh on
 * its way to a reader is held in the tests of all templates (packages/ui/e2e/templates).
 */
export const whole = { bytes: 940 * MB, files: 40_000, fonts: 90 * MB } as const;

/**
 * For one template as a site of its own. By the page, not for the site as a whole: a magazine of forty articles
 * has 74 pages where an app has seven, and is 30 MB with pages hardly heavier than those of a documentation.
 */
export const live = {
  /** What its pages share: scripts, styles, fonts and pictures. The heaviest has 6 MB. */
  shared: 8 * MB,
  /** A page on average, with the index.txt that a click on a link asks for. Most have 90 to 210 kB. */
  page: 350 * kB,
} as const;

/** The live template that a file belongs to. */
const liveOf = (path: string) => /^templates\/[^/]+(?=\/)/.exec(path)?.[0];

/** A file's address says what kind of page it is. `undefined` for one that only leads on, or is no page of ours. */
export function kindOf(path: string, items: ReadonlyMap<string, Item>): PageKind | undefined {
  if (path === "index.html") return "landing";
  if (/^blocks\/[^/]+\//.test(path)) return "alone";
  if (path.startsWith("theme/")) return "tool";
  if (path.startsWith("changelog/")) return "changelog";
  if (path.startsWith("docs/icons/")) return "icons";
  if (liveOf(path)) return undefined;
  const item = items.get(path);
  if (item?.kind === "block") return "template";
  if (item?.kind === "template") return "whole";
  if (item) return isDrawn(item) ? "drawn" : "plain";
  const list =
    /^docs\/(?:components|templates|blocks|hooks|helpers|themes|fonts|variables|categories)\//;
  return list.test(path) ? "list" : "guide";
}

/** Pieces by the file of their page in the export: "docs/components/button/index.html". */
export const byPage = (items: readonly Item[]) =>
  new Map(items.filter(hasPage).map((item) => [`${itemHref(item).slice(1)}index.html`, item]));

const pack = promisify(gzip);
const attribute = (tag: string, name: string) =>
  new RegExp(`\\s${name}="([^"]*)"`, "i").exec(tag)?.[1];

/**
 * The scripts that come with a page, by their path in the export: every `<script src>` that a browser
 * of today loads, and every one named ahead in a `<link rel="preload" as="script">`. Each once.
 */
export function scriptsOf(html: string): string[] {
  const found = new Set<string>();
  for (const [tag, name] of html.matchAll(/<(script|link)\s[^>]*>/gi)) {
    const isScript = name?.toLowerCase() === "script";
    if (isScript && /\snomodule\b/i.test(tag)) continue;
    if (!isScript && !(/\srel="preload"/i.test(tag) && /\sas="script"/i.test(tag))) continue;
    // From /_next/ on, so that a base path doesn't matter.
    const [, path] = /(_next\/[^?#]*)/.exec(attribute(tag, isScript ? "src" : "href") ?? "") ?? [];
    if (path) found.add(path);
  }
  return [...found];
}

/** Weighs files, each once: most pages load the same scripts. */
function scales(out: string) {
  const known = new Map<string, Promise<number>>();
  return (path: string) => {
    const weight =
      known.get(path) ??
      readFile(join(out, path)).then(async (bytes) => (await pack(bytes, { level: 9 })).length);
    known.set(path, weight);
    return weight;
  };
}

/** The bytes of script that come with a page, gzipped. Throws when it names a file that isn't there. */
export async function scriptWeight(
  html: string,
  out: string,
  weigh: (path: string) => Promise<number> = scales(out),
): Promise<number> {
  const weights = await Promise.all(scriptsOf(html).map(weigh));
  return weights.reduce((sum, weight) => sum + weight, 0);
}

/** The one script of the site that holds these words, by its path in the export: what loads late is found by them. */
export async function chunkWith(text: string, out: string): Promise<string> {
  const folder = join(out, "_next", "static");
  const files = (await readdir(folder, { recursive: true })).filter((path) => path.endsWith(".js"));
  const found: string[] = [];
  for (const path of files) {
    if ((await readFile(join(folder, path), "utf8")).includes(text)) found.push(path);
  }
  const [only] = found;
  if (!only || found.length > 1) throw new Error(`${found.length} chunks hold "${text}"`);
  return `_next/static/${only.replaceAll("\\", "/")}`;
}

/** Whether a page shows this file, coloured or not. A few lines of it are none of a visitor's weight. */
export function showsFile(html: string, source: string): boolean {
  const lines = source
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 40);
  if (lines.length === 0) return false;
  const text = decoded(betweenTags(withoutScripts(html)));
  return lines.filter((line) => text.includes(line)).length > lines.length / 2;
}

export interface Page {
  path: string;
  kind: PageKind;
  /** Its HTML, and its `index.txt` when it fetches that to wake up. */
  html: number;
  /** Its `index.txt`, as it is. */
  data: number;
  gz: number;
  script: number;
}

export interface Weights {
  pages: Page[];
  /** Everything in the export, by its path. */
  files: ReadonlyMap<string, number>;
  /** The same of each other address, by its name. */
  others?: ReadonlyMap<string, ReadonlyMap<string, number>>;
  /** What is fetched later, gzipped, by its path. */
  late: ReadonlyMap<string, number>;
  problems: string[];
}

/** Does something with each, a few at a time. */
async function each<T>(all: readonly T[], run: (one: T) => Promise<void>): Promise<void> {
  const queue = all.values();
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (const one of queue) await run(one);
    }),
  );
}

/** Each file in a folder with its bytes. */
async function sizesIn(out: string): Promise<Map<string, number>> {
  const entries = await readdir(out, { recursive: true, withFileTypes: true });
  const files = new Map<string, number>();
  await each(
    entries.filter((entry) => entry.isFile()),
    async (entry) => {
      const path = join(entry.parentPath, entry.name);
      const name = path.slice(join(out).length + 1).replaceAll("\\", "/");
      files.set(name, (await stat(path)).size);
    },
  );
  return files;
}

/**
 * Reads the whole export, and what `others` have of it. `sourcesOf` gives the text of a section's files.
 */
export async function weigh(
  out: string,
  items: readonly Item[],
  sourcesOf: (item: Item) => readonly string[] = () => [],
  others: readonly { name: string; out: string }[] = [],
): Promise<Weights> {
  const files = await sizesIn(out);
  const elsewhere = new Map<string, Map<string, number>>();
  for (const { name, out } of others) elsewhere.set(name, await sizesIn(out));

  const byPath = byPage(items);
  const weighFile = scales(out);
  const pages: Page[] = [];
  const problems: string[] = [];
  const isPage = (path: string) => path.endsWith("/index.html") || path === "index.html";
  await each([...files.keys()].filter(isPage).sort(), async (path) => {
    const bytes = await readFile(join(out, path));
    const html = bytes.toString("utf8");
    const kind = kindOf(path, byPath);
    const beside = path.replace(/\.html$/, ".txt");
    // It leads on to another address, for a browser without script, and is next to nothing.
    if (!kind || /<meta http-equiv="refresh"/i.test(html)) return;
    try {
      const script = await scriptWeight(html, out, weighFile);
      const data = files.get(beside) ?? 0;
      const fetched = fetchesData(html);
      const apart = fetched ? (await pack(await readFile(join(out, beside)))).length : 0;
      pages.push({
        path,
        kind,
        html: bytes.length + (fetched ? data : 0),
        data,
        gz: (await pack(bytes)).length + apart,
        script,
      });
    } catch (error) {
      problems.push(`${path} names a script that isn't there: ${(error as Error).message}`);
    }
    const item = byPath.get(path);
    if (item?.kind === "block" && sourcesOf(item).some((source) => showsFile(html, source))) {
      problems.push(
        `${path} holds a file of the section: its code has to come when it is asked for`,
      );
    }
  });

  const late = new Map<string, number>();
  const isLate = (path: string) => later.some(({ files }) => files.test(path));
  await each([...files.keys()].filter(isLate), async (path) => {
    late.set(path, await weighFile(path));
  });
  for (const place of others) {
    const weighOther = scales(place.out);
    await each([...(elsewhere.get(place.name)?.keys() ?? [])].filter(isLate), async (path) => {
      late.set(path, await weighOther(path));
    });
  }
  return {
    pages: pages.sort((a, b) => (a.path < b.path ? -1 : 1)),
    files,
    ...(elsewhere.size > 0 && { others: elsewhere }),
    late,
    problems,
  };
}

/** One line of the report. */
export interface Row {
  title: string;
  count: number;
  sum: number;
  average: number;
  /** The three largest, by name. */
  largest: readonly { name: string; size: number }[];
  limit: number;
  unit: "bytes" | "files";
  state: "good" | "near" | "over";
}

const total = (sizes: readonly number[]) => sizes.reduce((sum, size) => sum + size, 0);

/** So many of a kind's lightest pages stand for what is on all of them. */
const LIGHT = 10;

const NEAR = 0.95;
const stateOf = (used: number, limit: number): Row["state"] =>
  used > limit ? "over" : used >= NEAR * limit ? "near" : "good";

/** Beside its title, what a limit holds against: the largest, unless told another number. */
function row(
  title: string,
  all: readonly (readonly [name: string, size: number])[],
  limit: number,
  judged?: number,
): Row {
  const sorted = [...all].sort((a, b) => b[1] - a[1]);
  const sum = total(all.map(([, size]) => size));
  const used = judged ?? sorted[0]?.[1] ?? 0;
  return {
    title,
    count: all.length,
    sum,
    average: all.length > 0 ? sum / all.length : 0,
    largest: sorted.slice(0, 3).map(([name, size]) => ({ name, size })),
    limit,
    unit: "bytes",
    state: stateOf(used, limit),
  };
}

const nameOf = (path: string) => `/${path.replace(/index\.html$/, "")}`;

/** Holds the weights against the limits: a row for each, and a line for each page or file that is over. */
export function judge({ pages, files, others = new Map(), late, problems: found }: Weights) {
  const rows: Row[] = [];
  const problems = [...found];
  const over = (name: string, size: number, limit: number, what: string) => {
    if (size > limit) problems.push(`${name}: ${show(size)} ${what}, over ${show(limit)}`);
  };
  for (const [kind, limit] of Object.entries(limits) as [PageKind, Limit][]) {
    const own = pages.filter((page) => page.kind === kind);
    if (own.length === 0) continue;
    const by = (key: "html" | "data" | "gz" | "script") =>
      own.map((page) => [nameOf(page.path), page[key]] as const);
    for (const [key, what, says] of [
      ["script", "script, gzipped", "of script, gzipped"],
      ["html", "HTML", "of HTML"],
      ["gz", "HTML, gzipped", "of HTML, gzipped"],
    ] as const) {
      const title = `${limit.title}: ${what}`;
      const usual = by(key).filter(([name]) => !exceptions[name]?.[key]);
      rows.push(row(title, usual, limit[key]));
      for (const [name, size] of usual) over(name, size, limit[key], says);
      for (const [name, size] of by(key)) {
        const most = exceptions[name]?.[key];
        if (!most) continue;
        rows.push(row(`${title}, ${name}`, [[name, size]], most));
        over(name, size, most, says);
      }
    }
    for (const [key, what] of [
      ["script", "script, gzipped,"],
      ["html", "HTML"],
      ["data", "data for a link"],
    ] as const) {
      const most = limit.frame?.[key];
      if (!most) continue;
      const light = by(key)
        .sort((a, b) => a[1] - b[1])
        .slice(0, LIGHT);
      const average = total(light.map(([, size]) => size)) / light.length;
      const title = `${limit.title}: ${what} of the ten lightest`;
      rows.push(row(title, light, most, average));
      over(title, average, most, "on average");
    }
  }
  for (const { title, files: which, most, together } of later) {
    const own = [...late].filter(([path]) => which.test(path));
    if (own.length === 0) continue;
    const sum = total(own.map(([, size]) => size));
    rows.push(row(`${title}, gzipped`, own, most, together && sum));
    if (together) over(title, sum, most, "together, gzipped");
    else for (const [path, size] of own) over(`/${path}`, size, most, "gzipped");
  }
  // Wherever it stands. A page that only leads on has the path of the one that it leads to, which counts.
  const everything = new Map([...files, ...[...others.values()].flatMap((other) => [...other])]);
  const own = [...everything].filter(([path]) => path.startsWith("fonts/"));
  const fonts = total(own.map(([, size]) => size));
  if (fonts > 0) rows.push(row("Fonts to look at", own, whole.fonts, fonts));
  over("Fonts to look at", fonts, whole.fonts, "together");
  const sites = new Map<string, { shared: number; written: number; pages: number }>();
  for (const [path, size] of everything) {
    const folder = liveOf(path);
    if (!folder) continue;
    const site = sites.get(folder) ?? { shared: 0, written: 0, pages: 0 };
    sites.set(folder, site);
    const isPage = path.endsWith(".html");
    if (isPage) site.pages += 1;
    if (isPage || path.endsWith("/index.txt")) site.written += size;
    else site.shared += size;
  }
  if (sites.size > 0) {
    const all = [...sites].map(([folder, site]) => ({ name: `/${folder}/`, ...site }));
    const shared = all.map((site) => [site.name, site.shared] as const);
    const page = all.map((site) => [site.name, site.written / Math.max(site.pages, 1)] as const);
    rows.push(row("Live template: what its pages share", shared, live.shared));
    rows.push(row("Live template: a page, on average", page, live.page));
    for (const [name, size] of shared) over(name, size, live.shared, "beside its pages");
    for (const [name, size] of page) over(name, size, live.page, "for a page, on average");
  }
  const address = (title: string, name: string, files: ReadonlyMap<string, number>) => {
    // By folder, which says where the weight is.
    const folders = new Map<string, number>();
    for (const [path, size] of files) {
      const [folder = ""] = path.split("/");
      const name = path.includes("/") ? `/${folder}/` : "/";
      folders.set(name, (folders.get(name) ?? 0) + size);
    }
    const bytes = total([...files.values()]);
    const count = files.size;
    rows.push({ ...row(`${title}, by folder`, [...folders], whole.bytes, bytes), count });
    over(name, bytes, whole.bytes, "altogether");
    rows.push({
      title: `${title}: files`,
      count,
      sum: count,
      average: 0,
      largest: [],
      limit: whole.files,
      unit: "files",
      state: stateOf(count, whole.files),
    });
    if (count > whole.files) {
      problems.push(`${name}: ${number(count)} files, over ${number(whole.files)}`);
    }
  };
  if (others.size === 0) address("Whole site", "The whole site", files);
  else address("Site without its other addresses", "The site without its other addresses", files);
  for (const [name, own] of others) address(`Address "${name}"`, `The address "${name}"`, own);
  return { rows, problems };
}

const number = (value: number) => Math.round(value).toLocaleString("en-US");

/** "257.1 kB", "1.2 MB", "850 MB". */
export function show(bytes: number): string {
  const [size, unit] = bytes >= MB ? [bytes / MB, "MB"] : [bytes / kB, "kB"];
  return `${size.toLocaleString("en-US", { maximumFractionDigits: 1 })} ${unit}`;
}

const heads = ["", "Pages or files", "Sum", "Average", "Largest", "Limit"];
const mark = { good: "", near: "near: ", over: "OVER: " };

const cells = (row: Row) => {
  if (row.unit === "files") return [row.title, number(row.count), "", "", "", number(row.limit)];
  const largest = row.largest.map(({ name, size }) => `${name} ${show(size)}`).join(", ");
  return [row.title, number(row.count), show(row.sum), show(row.average), largest, show(row.limit)];
};

/** The report for a terminal. */
export function asText(rows: readonly Row[]): string {
  const table = [
    heads,
    ...rows.map((row) => [mark[row.state] + row.title, ...cells(row).slice(1)]),
  ];
  const widths = heads.map((_, at) => Math.max(...table.map((line) => line[at]?.length ?? 0)));
  return table
    .map((line) =>
      line
        .map((cell, at) => cell.padEnd(widths[at] ?? 0))
        .join("  ")
        .trimEnd(),
    )
    .join("\n");
}

/** The report for the summary of a run on GitHub. */
export function asMarkdown(rows: readonly Row[], problems: readonly string[]): string {
  const line = (cells: readonly string[]) => `| ${cells.join(" | ")} |`;
  return [
    "## What the docs site weighs",
    "",
    ...problems.map((problem) => `- **${problem}**`),
    ...(problems.length > 0 ? [""] : []),
    line(heads),
    line(heads.map((_, at) => (at === 0 || at === 4 ? "---" : "---:"))),
    ...rows.map((row) => {
      const [title = "", ...rest] = cells(row);
      const state = { good: title, near: `${title} (over 95%)`, over: `**${title} (over)**` };
      return line([state[row.state], ...rest]);
    }),
    "",
  ].join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const out = process.argv[2] ?? join(import.meta.dirname, "..", "..", "apps", "docs", "out");
  if (!existsSync(join(out, "index.html"))) {
    console.error(`${out} holds no site: run npm run docs:build first`);
    process.exit(1);
  }
  const library = await loadLibrary();
  const filesOf = (item: Item) => blockFiles(library, item.id).map(library.read);
  const { rows, problems } = judge(
    await weigh(out, library.items, filesOf, foldersBeside(join(out))),
  );
  console.log(asText(rows));
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary) appendFileSync(summary, asMarkdown(rows, problems));
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exitCode = 1;
}
