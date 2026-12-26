/**
 * The pictures of the product, which lie in public/product/: what each shows, in one sentence, for those who
 * don't see it. Each has four files. `board-light.avif` and `board-dark.avif` are the whole screen by day and by
 * night, 1344 by 1008. `board-detail-light.avif` and `board-detail-dark.avif` are a part of it that can be read
 * on a phone, 1080 by 810.
 */
export const pictures = {
  board:
    "The board of an open house: jobs in columns, and two that nobody has taken yet stand first.",
  calendar:
    "Days of a week with shifts, rooms and the ladder at their hours, until the doors open on Friday at six.",
  change:
    "What forty guests more change: the old and the new number of chairs, glasses and programmes, each with a name.",
  checklist:
    "The list of the day. To hang the signs is next, large and lit, and the jobs after it wait below.",
  job: "A job that went from Ada to Kwabena, with its photos and what they said about it.",
  places: "Ten places, the latest first, each with its state and how many of its jobs are done.",
  report: "A bar for the guests of each evening. The book fair has the highest.",
  things:
    "Who has the ladder, the projector and the lights on which day. The microphones are in repair.",
};

export type PictureName = keyof typeof pictures;
