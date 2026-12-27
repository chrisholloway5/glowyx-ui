import { Link } from "glowyx-ui";
import type { ReactNode } from "react";
import { ProductPicture } from "@/components/product-picture";
import { prices } from "./prices";
import { pages, site } from "./site";
import type { Story } from "./stories";

export const storyLabels = {
  /** Above the changes of the release, below the story. */
  changes: "All that is different",
  /** The name of the links to the stories beside this one, for a screen reader, and what stands on them. */
  more: "More news",
  newer: "Newer",
  older: "Older",
};

/**
 * What stands on the page of each story: plain elements, which components/story-text.tsx sets. Its title
 * is in stories.ts. Below it the page itself writes every change of the release, so none has to be said twice.
 */
export const storyContent: Record<Story["id"], ReactNode> = {
  "one-number": (
    <>
      <p>
        On Tuesday the school calls: forty more are coming on Friday. That used to be the start of a
        long evening. Somebody changed the list of chairs, somebody else thought of the glasses, and
        the programmes were printed for the old number.
      </p>
      <p>
        Now you change the number of guests, and nothing else. {site.name} works out what hangs on
        it, and shows you the old numbers beside the new ones before anybody else sees them.
      </p>
      <figure>
        <div className="overflow-hidden rounded-xl border border-border">
          <ProductPicture name="change" />
        </div>
        <figcaption>Five things hang on the number here, and somebody knows of each.</figcaption>
      </figure>
      <h2>How it knows</h2>
      <p>
        When you write down a job, you can say what it counts: a chair for each guest, two glasses
        for each guest, somebody at the door for every eighty. What counts nothing stays as it is.
      </p>
      <h2>Who hears of it</h2>
      <p>
        One press tells the others. A line stands above the list of the day until everybody has read
        it, and you see who hasn’t. Only those whose own job is different now get a mail.
      </p>
      <h2>What you have to do</h2>
      <p>
        Nothing. In a plan that is older than this, {site.name} asks you the first time which of
        your numbers hang on the guests. It remembers the answer for next year’s plan too.
      </p>
    </>
  ),
  print: (
    <>
      <p>
        Whoever carries a table has no hand free for a phone. So the list of the day now also hangs
        on the door, large enough to be read on the way past.
      </p>
      <p>
        One press prints a day, a room or the shifts of one person. It is one sheet, black on white.
        The next three jobs stand on top, twice as large as the rest, and beside each is a box for a
        pencil.
      </p>
      <h2>When the plan changes</h2>
      <p>
        At the foot of the sheet stands when it was printed. If something has changed since then,
        the list on the phones says that the paper on the door is old, and offers to print it again.
      </p>
      <h2>Where it has helped so far</h2>
      <ul>
        <li>At the back door, for those who only come to carry.</li>
        <li>In the kitchen, where phones and flour don’t go together.</li>
        <li>In the pocket of somebody who would rather have paper.</li>
      </ul>
    </>
  ),
  offline: (
    <>
      <p>
        Under most stages there is no signal. Cellars, old libraries and the back rooms of museums
        are no better, and that is where people look at the list the most.
      </p>
      <p>
        So the day now lies on the phone itself. Open the list once where there is a connection, and
        it goes down the stairs with you.
      </p>
      <figure>
        <div className="overflow-hidden rounded-xl border border-border">
          <ProductPicture name="checklist" />
        </div>
        <figcaption>The list says when it can’t reach the others, and goes on.</figcaption>
      </figure>
      <h2>What works down there</h2>
      <ul>
        <li>Read the list, the notes, and who does what.</li>
        <li>Tick off what is done.</li>
        <li>Write a note for the others.</li>
      </ul>
      <p>
        Photos, and jobs that you hand to somebody else, wait. They go out as soon as you are back
        upstairs, without a press.
      </p>
      <h2>When two people tick off the same job</h2>
      <p>
        Then it is done once, at the earlier time. If two notes say different things, both stay, and
        those who plan decide.
      </p>
      <h2>Which plans have it</h2>
      <p>
        {prices.house.name} and {prices.town.name}. In {prices.room.name} the list needs a
        connection. <Link href={pages.pricing.href}>Compare the plans</Link>
      </p>
    </>
  ),
};
