import { allJobs, type Job } from "@/lib/jobs";
import { allPeople } from "@/lib/people";
import { allProjects, type Project } from "@/lib/projects";
import { allServices, type Service } from "@/lib/services";
import { addressOf } from "./address";
import { colour, email, name, url } from "./office";

/*
 * Every page of the site, once. The menus, the sitemap and the pictures of shared links take them from here. It reads
 * the folders of content/, so it is for the server alone: what runs in the browser takes content/office.ts.
 */

export const site = {
  name,
  url,
  colour,
  email,
  description: `${name} is an office in Ardlacken for nothing but stairs: drawn, reckoned, built, and visited again a year later.`,
};

export interface Page {
  title: string;
  /** One sentence for a search engine, and for whoever is sent the link. */
  description: string;
  href: string;
}

const page = (path: `/${string}`, title: string, description: string): Page => ({
  title,
  description,
  href: addressOf(path),
});

export const pages = {
  home: page("/", "We only build stairs", site.description),
  work: page(
    "/work",
    "Work",
    "Stairs down a cliff, around a tower, between two roofs and in a narrow house, with what each one cost and what we would do differently.",
  ),
  services: page(
    "/services",
    "Services",
    "What we can do for a stair that you need, have or doubt, with prices, how long it takes and who does it.",
  ),
  people: page(
    "/people",
    "People",
    "Who measures, draws, reckons, saws and welds at our office, and which places are free. The dog is on the page as well.",
  ),
  contact: page(
    "/contact",
    "Contact",
    "Choose half an hour for a first talk, in your own time zone. It costs nothing, and afterwards you know what your stair can be.",
  ),
  imprint: page("/imprint", "Imprint", "Who is behind this website, and how you reach us."),
  privacy: page(
    "/privacy",
    "Privacy",
    "What this website knows about you, what the two forms send, and how long we keep it.",
  ),
};

/** Whether there is anything to say on a page. One without is left out everywhere, and its address leads nowhere. */
export const hasPage = (one: Page): boolean => {
  if (one === pages.work) return allProjects().length > 0;
  if (one === pages.services) return allServices().length > 0;
  if (one === pages.people) return allPeople().length > 0 || allJobs().length > 0;
  return true;
};

export interface MenuPage extends Page {
  /** A few words beside it in the menu. */
  note: string;
  /** Of public/pictures/. Shows on a wide page, while the pointer or the focus is on the word. */
  picture: string;
}

/** What stands in the menu. */
export const menu = (): MenuPage[] =>
  [
    {
      ...pages.work,
      note: `${allProjects().length} stairs, with what they cost`,
      picture: "beach.webp",
    },
    { ...pages.services, note: "From a creak to a cliff", picture: "house-near.webp" },
    { ...pages.people, note: `${allPeople().length}, and a dog`, picture: "door.webp" },
    { ...pages.contact, note: "Half an hour, free", picture: "lane.webp" },
  ].filter(({ href }) => Object.values(pages).some((page) => page.href === href && hasPage(page)));

export const pageOfProject = ({ id, title, description }: Project): Page =>
  page(`/work/${id}`, title, description);

export const pageOfService = ({ id, name: title, description }: Service): Page =>
  page(`/services/${id}`, title, description);

export const pageOfJob = ({ id, title, description }: Job): Page =>
  page(`/jobs/${id}`, title, description);

/** Where all jobs stand: among the people. */
export const jobsHref = `${pages.people.href}#jobs`;

/** The booking with a service named, so that whoever answers knows what it is about. */
export const talkAbout = ({ id }: Service) => `${pages.contact.href}?about=${id}`;

/** For the sitemap and the pictures of shared links. */
export const allPages = (): Page[] => [
  ...Object.values(pages).filter(hasPage),
  ...allProjects().map(pageOfProject),
  ...allServices().map(pageOfService),
  ...allJobs().map(pageOfJob),
];
