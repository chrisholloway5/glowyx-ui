import { addressOf } from "./paper";

/** The addresses of the feeds: one with everything, and one for each subject and each writer. */
export const feeds = {
  all: addressOf("/feed.xml"),
  of: (id: string) => addressOf(`/feeds/${id}.xml`),
};
