import type { ReactNode } from "react";

export interface Note {
  /** Its address: /notes/four-seconds. Keep it when the title changes. */
  id: string;
  title: string;
  /** The day on which it came out, "2026-11-08". */
  date: string;
  /** One sentence for the list, for a search engine and for whoever is sent the link. */
  description: string;
  /** Plain elements: paragraphs, h2, lists, quotes, pictures. */
  text: ReactNode;
}

/** The large sentence above them. */
export const sentence = "What I find out on the way.";

/** All notes, in any order: the site puts the newest first. With an empty list the page says that there is none yet. */
export const notes: readonly Note[] = [
  {
    id: "four-seconds",
    title: "A poster has four seconds",
    date: "2026-11-08",
    description:
      "I stood beside my own poster with a watch. What people see on their way past, and what they only see when they wait.",
    text: (
      <>
        <p>
          In October I stood beside one of my posters for an hour, with a watch, and pretended to
          wait for a bus. I counted how long people looked. Most didn’t. Those who did looked for
          about four seconds, and nearly all of them kept walking.
        </p>
        <p>
          Four seconds are enough for one thing. They are enough for a red sun and three letters.
          They aren’t enough for a red sun, three letters, a date, a place, a price and the names of
          those who paid for it.
        </p>
        <h2>Then the bus is late</h2>
        <p>
          The second kind of reader has eleven minutes and nothing else to do. They come closer.
          They read the small line at the foot of the sheet, and then the line below that. For them
          I put in what nobody needs: the hour of high water, or the name of the paper.
        </p>
        <p>
          So I draw every poster twice. Once for four seconds, from across the road. Once for eleven
          minutes, from as close as a nose. If the two quarrel, the road wins.
        </p>
      </>
    ),
  },
  {
    id: "walk-it-first",
    title: "Walk it before you draw it",
    date: "2026-06-21",
    description:
      "Why a sign with minutes is kinder than a sign with metres, and how I learned that from somebody who was three.",
    text: (
      <>
        <p>
          When a garden asked me for signs, I asked for a map. They sent one, and I drew eleven
          signs in a week. They were good signs. Then I walked the garden, and nine of them stood
          where nobody has a question.
        </p>
        <p>
          People don’t ask where they are. They ask at a fork, at a door that might be closed, and
          at the foot of a hill. They ask when a child begins to pull at their hand. None of that is
          on a map.
        </p>
        <h2>What I do now</h2>
        <ol>
          <li>I walk every path once alone, and write down where I slow down.</li>
          <li>I walk it again with somebody who is slower than I am.</li>
          <li>I hang up paper where a sign should go, and come back after a week.</li>
          <li>Then I draw.</li>
        </ol>
        <p>
          It takes two weeks longer. It also takes fewer signs, so the garden paid less in the end,
          which I mention to everybody who thinks that I just like walking.
        </p>
      </>
    ),
  },
  {
    id: "nine-ways-to-draw-rain",
    title: "Nine ways to draw rain",
    date: "2025-09-14",
    description:
      "Rain is a line that falls. How steep it falls, how thick it is and where it stops says which rain it is.",
    text: (
      <>
        <p>
          For a book cover I drew rain for three weeks. The first eight were wrong, and each was
          wrong in a way that taught me something.
        </p>
        <p>
          Drops looked like tears. Straight lines looked like a barcode. Thin lines looked like
          hair, thick ones like bars, and lines of different lengths looked like a mistake at the
          printer’s. When they stopped above the edge, it looked as if the rain had thought better
          of it.
        </p>
        <h2>The ninth</h2>
        <p>
          The one on the cover is dull to describe: forty-six lines, all as thick as each other, all
          leaning the same way. What makes it rain is the lean. It is about as much as somebody
          leans who walks into it.
        </p>
        <p>
          I still have the other eight. One of them became hail on the next book, and it is the one
          that people like best.
        </p>
      </>
    ),
  },
  {
    id: "before-i-say-yes",
    title: "Four questions before I say yes",
    date: "2025-03-02",
    description:
      "What I ask before each work, why I ask it, and the one answer after which I say no.",
    text: (
      <>
        <p>
          I like most work, which makes it hard to say no to any. So I have four questions, and ask
          them in the first letter.
        </p>
        <h2>Where will people be when they see it?</h2>
        <p>
          At a wall, at a table, on a pier in the wind? The answer decides nearly everything: how
          large, how loud, and on what.
        </p>
        <h2>What do they do then?</h2>
        <p>If the answer is “they should feel something”, I ask again.</p>
        <h2>Who says when it’s done?</h2>
        <p>
          One person is good. Two are fine. When it’s a group, I ask who among them will ring me.
        </p>
        <h2>What happens if we don’t make it?</h2>
        <p>
          This is the one. If nothing happens, I say so, and we both save some money. It has cost me
          three works, and I would lose them again.
        </p>
      </>
    ),
  },
];
