import { findText } from "glowyx-ui";
import {
  type Answer,
  type Kind,
  perPage,
  type Result,
  type Search,
} from "./search-results-page-data";

/*
 * A search for the sample, in a list that comes along with the page. For a site of some hundred pages that is
 * enough: write the list as you build the site. For a larger one ask your server, with the same function.
 */

const row = (kind: Kind, title: string, href: string, text: string, more?: Partial<Result>) => ({
  kind,
  title,
  href,
  text,
  ...more,
});

const pages: readonly Result[] = [
  row(
    "page",
    "Bins and recycling",
    "/waste",
    "Which bins you have, when they are emptied, and what goes into each of them.",
  ),
  row(
    "page",
    "Bin days",
    "/waste/days",
    "Look up the day for your street. Bins are emptied from 7 in the morning, so put them out the evening before.",
  ),
  row(
    "page",
    "Report a missed bin",
    "/waste/missed",
    "Tell us by the end of the next day. We come back for missed bins within two working days.",
  ),
  row(
    "page",
    "Order a new bin",
    "/waste/new",
    "New bins are free if yours is broken or was stolen. A second one for paper costs nothing either.",
  ),
  row(
    "page",
    "Garden waste",
    "/waste/garden",
    "Brown bins for grass, leaves and branches, every two weeks from March to November. You pay once a year.",
  ),
  row(
    "page",
    "Help with carrying your bins",
    "/waste/help",
    "If nobody in your home can carry the bins to the road, we fetch them from your door and bring them back.",
  ),
  row(
    "page",
    "Bins for shops and offices",
    "/business/waste",
    "What a business pays for its bins, and how to change how often they are emptied.",
  ),
  row(
    "page",
    "Large things",
    "/waste/large",
    "Sofas, fridges and beds don’t go into the bins. We collect up to five things from your home.",
  ),
  row(
    "page",
    "Moving house",
    "/moving",
    "Tell us your new address once. We change your council tax, your vote and the bins for you.",
  ),
  row(
    "help",
    "What goes into which bin?",
    "/help/which-bin",
    "Paper and card into the bin with the blue lid, glass and tins into the green one, all else that doesn’t rot into the grey one.",
  ),
  row(
    "help",
    "My bin wasn’t emptied. What now?",
    "/help/not-emptied",
    "Look for a tag on the handle first: it says why. Bins that are too heavy or hold the wrong things stay where they are.",
  ),
  row(
    "help",
    "When are bins emptied after a holiday?",
    "/help/holidays",
    "One day later than usual, for the whole week. Friday’s bins are emptied on Saturday.",
  ),
  row(
    "help",
    "Can I put a pizza box into the paper bin?",
    "/help/pizza",
    "Yes, without the pizza. A little grease does no harm.",
  ),
  row(
    "help",
    "Where do batteries go?",
    "/help/batteries",
    "Never into the bins: they set fire to the lorry. Every shop that sells them takes them back.",
  ),
  row(
    "help",
    "How do I clean my bin?",
    "/help/clean",
    "Newspaper at the bottom keeps food bins clean. We don’t wash them, but several firms in town do.",
  ),
  row(
    "help",
    "Who owns the bin?",
    "/help/owner",
    "We do. Please leave the bins behind when you move.",
  ),
  row(
    "help",
    "May I put out more than my bin holds?",
    "/help/more",
    "Paper and card beside the blue bin are taken along if they are tied. Bags beside the other bins aren’t.",
  ),
  row(
    "help",
    "The lorry can’t get into my street",
    "/help/street",
    "If parked cars are in the way we try again the same day. Leave your bins out until the evening.",
  ),
  row(
    "help",
    "Bins in a block of flats",
    "/help/flats",
    "They belong to the house. Ask the manager if they are full too early, and we talk to them about larger ones.",
  ),
  row(
    "news",
    "Bins a day later in the last week of August",
    "/news/august-holiday",
    "Because of the holiday on Monday all bins are emptied one day later, from Tuesday to Saturday.",
    { date: "2026-08-24" },
  ),
  row(
    "news",
    "New lorries run on electricity",
    "/news/lorries",
    "Six new lorries empty the bins from September. They are so quiet that the crews had to learn to call out.",
    { date: "2026-08-11" },
  ),
  row(
    "news",
    "Less in the grey bins",
    "/news/less",
    "Every home threw away 14 kg less than last year. Most of it went into the green bins instead.",
    { date: "2026-07-02" },
  ),
  row(
    "news",
    "Bins in the park now have a lid",
    "/news/park",
    "The crows of Mill Park have lost. Forty bins got a lid that only people can open.",
    { date: "2026-05-19" },
  ),
  row(
    "news",
    "Brown bins: sign up again until March",
    "/news/garden",
    "The year for garden waste ends in February. Whoever wants to keep the brown bin signs up again.",
    { date: "2026-02-03" },
  ),
  row(
    "news",
    "Snow: bins stay where they are",
    "/news/snow",
    "The lorries can’t drive today. Leave your bins out, we come as soon as the hill is clear.",
    { date: "2026-01-09" },
  ),
  row(
    "file",
    "Bin calendar 2026",
    "/files/bin-calendar-2026.pdf",
    "All bins and all streets on two pages, to print and put on the fridge.",
    { size: 245_000 },
  ),
  row(
    "file",
    "Prices for business bins",
    "/files/business-bins-2026.xlsx",
    "What each size of bin costs a business for a month, a quarter and a year.",
    { size: 38_400 },
  ),
  row(
    "file",
    "What goes where, in nine languages",
    "/files/what-goes-where.pdf",
    "A picture for each of the bins, with the words in nine languages.",
    { size: 1_820_000 },
  ),
  row(
    "file",
    "Rules for waste in new buildings",
    "/files/new-buildings.docx",
    "How much room architects have to leave for bins, and how wide the way to the road must be.",
    { size: 91_000 },
  ),
  row(
    "file",
    "Report on waste, 2025",
    "/files/waste-report-2025.pdf",
    "What was in the bins of Brindlemoor in 2025, where it went, and what it cost.",
    { size: 3_460_000 },
  ),
  row(
    "person",
    "Nadia Holroyd",
    "/people/nadia-holroyd",
    "Leads the crews that empty the bins. Speaks at the open day in June.",
  ),
  row(
    "person",
    "Piotr Zielak",
    "/people/piotr-zielak",
    "Orders and repairs: new bins, broken lids and lost wheels.",
  ),
  row(
    "person",
    "Grace Oyelaran",
    "/people/grace-oyelaran",
    "Advises shops and offices on bins and contracts.",
  ),
  row(
    "person",
    "Councillor Hugh Penrose",
    "/people/hugh-penrose",
    "Speaks for roads, parks and bins in the council.",
  ),
  row("page", "Council tax", "/council-tax", "What you pay, how to pay it, and who pays less."),
  row(
    "page",
    "Pay your council tax",
    "/council-tax/pay",
    "By direct debit, by card or at the post office.",
  ),
  row(
    "page",
    "Parking permits",
    "/parking/permits",
    "For people who live in a street with a parking zone, and for their visitors.",
  ),
  row(
    "page",
    "Libraries",
    "/libraries",
    "Opening hours of the three libraries, and how to keep a book for longer.",
  ),
  row(
    "page",
    "Swimming pool",
    "/pool",
    "Lanes, lessons and prices. Children under five swim free.",
  ),
  row(
    "page",
    "Report a hole in the road",
    "/roads/report",
    "Show us on a map where it is. We look at it within three working days.",
  ),
  row(
    "help",
    "How do I get a new library card?",
    "/help/library-card",
    "Bring something with your name and address to any library.",
  ),
  row(
    "news",
    "Mill Bridge closed for a week",
    "/news/mill-bridge",
    "The road over the bridge gets a new surface. The way on foot stays open.",
    { date: "2026-08-17" },
  ),
];

/** `missed bins "new address"`: each word for itself, and what stands between quotes as it is. */
export function wordsOf(query: string): string[] {
  return Array.from(query.matchAll(/["“”„«]([^"“”„»]+)["“”»]|[^\s"“”„«»]+/g), ([all, phrase]) =>
    (phrase ?? all).trim(),
  ).filter(Boolean);
}

/** Of a word in the plural also the singular: "bins" finds a page about one bin. */
const formsOf = (word: string) =>
  /[^s]s$/i.test(word) && word.length > 3 ? [word, word.slice(0, -1)] : [word];
const has = (text: string, word: string) =>
  formsOf(word).some((form) => findText(text, form, { terms: "phrase", limit: 1 }).length > 0);

const known = [
  ...new Set(
    pages.flatMap(({ title, text }) => `${title} ${text}`.toLowerCase().match(/\p{L}{3,}/gu) ?? []),
  ),
];

/** How many letters have to change to make one word of the other. Two that stand in the wrong order are one change. */
function apart(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, at) => at);
  for (let i = 1; i <= a.length; i++) {
    const now = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      let least = Math.min(
        (now[j - 1] ?? 0) + 1,
        (last[j] ?? 0) + 1,
        (last[j - 1] ?? 0) + (same ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        least = Math.min(least, (before[j - 2] ?? 0) + 1);
      }
      now.push(least);
    }
    before = last;
    last = now;
  }
  return last[b.length] ?? 0;
}

const nearestTo = (word: string) =>
  known
    .map((other) => ({ other, far: apart(word.toLowerCase(), other) }))
    .filter(({ far }) => far > 0 && far <= (word.length > 5 ? 2 : 1))
    .sort((a, b) => a.far - b.far)[0]?.other;

/** What finds something in place of words that don't: with a letter mended, or with words taken out. */
function nearTo(words: readonly string[]): string[] {
  const finds = (some: readonly string[]) =>
    some.length > 0 &&
    pages.some(({ title, text }) => some.every((word) => has(`${title} ${text}`, word)));
  const mended = words.map((word) => (finds([word]) ? word : (nearestTo(word) ?? word)));
  const shorter = mended.map((_, at) => mended.filter((_, other) => other !== at));
  const single = mended.map((word) => [word]);
  return [...new Set([mended, ...shorter, ...single].filter(finds).map((some) => some.join(" ")))]
    .filter((some) => some !== words.join(" "))
    .slice(0, 3);
}

/** The answer at once, for the first page that a server sends. */
export function searchIndex(query: string, kind: Kind | null, page: number): Answer {
  const words = wordsOf(query);
  const found = pages
    .filter(({ title, text }) => words.every((word) => has(`${title} ${text}`, word)))
    .map((one) => ({ one, inTitle: words.filter((word) => has(one.title, word)).length }))
    // What has the words in its title comes first. All else stays as it is in the list.
    .sort((a, b) => b.inTitle - a.inTitle)
    .map(({ one }) => one);
  const counts: Partial<Record<Kind, number>> = {};
  for (const one of found) counts[one.kind] = (counts[one.kind] ?? 0) + 1;
  return {
    results: found
      .filter((one) => !kind || one.kind === kind)
      .slice((page - 1) * perPage, page * perPage),
    counts,
    words: words.flatMap(formsOf),
    best:
      words.length === 1 && has("bins", words[0] ?? "")
        ? {
            title: "This week: Thursday, the blue lid",
            text: "Paper and card, put out by 7 in the morning. Some streets have another day.",
            link: { label: "Look up your street", href: "/waste/days" },
          }
        : null,
    near: found.length > 0 ? [] : nearTo(words),
  };
}

export const sampleSearch: Search = async (query, { kind, page }) => searchIndex(query, kind, page);
