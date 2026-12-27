/**
 * The office: what the header, the foot, the imprint, the mails and search engines take from here, also the scripts
 * in the browser. What you change here changes everywhere.
 */

/** The name, here and nowhere else. */
export const name = "Winder & Newel";
/** For the large letters at the foot, on a phone. `undefined` for a name of up to ten letters. */
export const shortName: string | undefined = "W & N";

/** Where the site stands on the web: for the sitemap, and for links that people share. */
export const url = "https://winder-newel.example";

/** Of the pictures beside a shared link, and of the bar around the page on a phone. White words stand on it. */
export const colour = "#191b12";

export const email = "office@winder-newel.example";
/** As people read it. Links take the figures out of it. */
export const phone = "+353 20 913 0147";

export const address = {
  street: "61 Rope Lane",
  /** Without one it is left out. */
  postcode: "",
  city: "Ardlacken",
  country: "Ireland",
  /** Its two letters, for search engines. */
  countryCode: "IE",
};

/** Your clock: free times, closing days of jobs and the time in the footer go by it. */
export const timeZone = "Europe/Dublin";

export const hours = "Monday to Thursday, 8 to 17";

/**
 * How one gets in without a step, or `null`. Say it before somebody has to ask. If there is no way, say where you
 * meet people instead.
 */
export const stepFree: string | null =
  "Without a step: from Chapel Road at the top of the lane, through the yard. Ring at the blue gate.";

/** The year it began. */
export const since = 2014;

/**
 * True for as long as the office, its people, its work and its customers are the invented ones that came with this
 * site: the foot of every page says so, jobs stay away from search engines, and quotes say what to ask for. Make it
 * false when all of it is yours.
 */
export const isSample: boolean = true;

/**
 * Where bookings and applications go: the address of your server, such as "https://winder-newel.example/api". What it is
 * asked, and what it may answer, stands in lib/server.ts. While this is `null`, a stand-in in the visitor's own browser
 * answers, nobody hears of anything, and both forms say so.
 */
export const server: string | null = null;
