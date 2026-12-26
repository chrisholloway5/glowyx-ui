import { cn } from "cn";
import {
  type Article,
  Avatar,
  Blockquote,
  BlockquoteSource,
  BlockquoteText,
  Callout,
  CalloutContent,
  CodeBlock,
  Figure,
  FigureCaption,
  FootnoteRef,
  type PlainDate,
  SamplePicture,
  SamplePortrait,
  Sidenote,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import type { ReactNode } from "react";

export const labels = {
  /** The name of the list of headings, beside the text or above it. */
  contents: "In this piece",
  part: (part: number, parts: number) => `Part ${part} of ${parts}`,
  /** Before the day of the last change, which shows if that was more than a day after the first. */
  updated: "Updated",
  minutes: (minutes: number) => `${minutes} min read`,
  /** Beside the title, for a piece that something had to be put right in. It leads to the foot. */
  corrected: "What we put right",
  /** The name of a list of several topics, for a screen reader. */
  topics: "Topics",
  /** Above the footnotes, and what a screen reader hears at them. */
  notes: "Notes",
  note: "Note",
  allNotes: "All notes",
  backToText: (note: string, place: number | undefined) =>
    place === undefined
      ? `Back to note ${note} in the text`
      : `Back to note ${note}, place ${place}`,
  corrections: "Put right",
  /** The name of the buttons, for a screen reader, and what each of them does. */
  share: "Share this piece",
  shareDevice: "Share",
  copy: "Copy link",
  copied: "Link copied",
  notCopied: "Not copied",
  email: "Send by email",
  /** The sign beside a heading. */
  copyHeading: "Copy link to this part",
  /** The name of the two links to the parts before and after, for a screen reader. */
  series: "The other parts",
};

/** The language of the dates. */
export const locale = "en-GB";

/** As your blog has it. The time to read comes from `words`, their number in the text. */
export const article: Article = {
  id: "two-new-planks",
  href: "#two-new-planks",
  title: "Two new planks",
  summary:
    "Larch, a steam box made of drainpipe, and four minutes to bend each plank before it is stiff again.",
  topics: [{ id: "boats", name: "Boats", href: "#topic-boats" }],
  authors: [
    { id: "ines", name: "Ines Haddad", href: "#author-ines" },
    { id: "marta", name: "Marta Ellingrud", href: "#author-marta" },
  ],
  published: "2026-04-09",
  updated: "2026-05-28",
  words: 1300,
  series: { id: "barn", title: "The boat in the barn", part: 4, parts: 5 },
};

/** The page with all parts of the series, or `null`. */
export const seriesHref: string | null = "#series-barn";

/** An `Avatar` for each author, or `null`: then the authors' own pictures, or their initials. */
export const portraits: ReactNode = (
  <>
    <Avatar>
      <SamplePortrait seed={7} crop="head" className="size-full" />
    </Avatar>
    <Avatar>
      <SamplePortrait seed={5} crop="head" className="size-full" />
    </Avatar>
  </>
);

/**
 * The largest thing in the window, so it should come first: an `img` with `width`, `height` and
 * `fetchPriority="high"`, and never `loading="lazy"`. `null` for none.
 */
export const picture: ReactNode = (
  <SamplePicture
    scene="workshop"
    label="A workshop: tools on the wall, a bench with drawers and a lamp."
  />
);

/** What the picture doesn't say by itself, and whose it is. Either may be `null`. */
export const caption: ReactNode =
  "The bench. A board of five metres goes over it, out of the door and into the rain.";
export const credit: ReactNode = "Drawing: Glowyx UI";

/** A picture in the text, as wide as the lines or, with `isWide`, into the margin beside them. */
const pictured = (scene: "workshop" | "harbour", label: string, words: string, isWide = false) => (
  <Figure width={isWide ? "wide" : "text"}>
    <div
      className={cn(
        "aspect-3/2 overflow-hidden rounded-xl bg-muted *:size-full *:object-cover",
        isWide && "@2xl:aspect-2/1",
      )}
    >
      <SamplePicture scene={scene} label={label} />
    </div>
    <FigureCaption>{words}</FigureCaption>
  </Figure>
);

const boards = [
  ["Larch", "590 kg", "£14", "5.00 m", "What she is made of"],
  ["Oak", "720 kg", "£26", "3.60 m", "Stronger than all the rest of the boat, which is no help"],
  ["Douglas fir", "530 kg", "£11", "6.00 m", "Splits at the nails"],
  ["Scots pine", "510 kg", "£6", "4.80 m", "Good for a shed"],
  ["Sapele", "640 kg", "£31", "4.20 m", "Comes four thousand miles, to be painted"],
] as const;

const plan = `{
  "wood": "larch",
  "thickness": 18,
  "boards": [
    { "plank": "third from the keel", "cut": 4400, "spare": 200 },
    { "plank": "fourth from the keel", "cut": 4180, "spare": 200 },
    { "plank": "whichever breaks", "cut": 4400, "spare": 200 }
  ],
  "holes": { "drill": "after bending", "every": 140, "size": 3.2 }
}`;

/** What comes before the first heading. */
export const opening: ReactNode = (
  <>
    <p>
      The boat from the barn has twenty-two planks, and twenty of them were sound. That is a better
      rate than most of the harbour has, and a much better one than the barn.
    </p>
    <p>
      The other two were the third and the fourth from the keel, on the side that had stood against
      the wall. A knife went into them as far as its handle. This is how we replaced them, what it
      came to, and the two things that we would do differently.
    </p>
  </>
);

export interface ArticlePart {
  /** Two parts may have the same title: the address of the second then ends in a 2. */
  title: string;
  /** Its address on the page, if it isn't to be made of the title. */
  id?: string;
  /** Whether it belongs to the part before it, one step further in. */
  sub?: boolean;
  content: ReactNode;
}
/**
 * The text by its headings, so that the contents beside it are always right. Everything that
 * `Prose` sets may stand in it, and every component. A text from MDX or a CMS goes in as `children`.
 */
export const parts: readonly ArticlePart[] = [
  {
    title: "How to tell that a plank has gone",
    content: (
      <>
        <p>
          Rot looks like very little. The paint holds together long after the wood behind it has
          given up, because paint has nothing else to do. Three things told us:
        </p>
        <ul>
          <li>
            <strong>The sound.</strong> Knock along the plank with the handle of a screwdriver. Good
            larch answers. Bad larch says nothing at all.
          </li>
          <li>
            <strong>The nails.</strong> Where the wood is wet, copper turns green and leaves a ring
            around itself. We counted eleven rings.
          </li>
          <li>
            <strong>The knife.</strong> Push, don't stab. If the point goes in by more than three
            millimetres and nobody has made an effort, mark the place with chalk.
          </li>
        </ul>
        <p>
          Mark more than you think.
          <Sidenote mark="none">
            We left a hand's width of sound wood at each end. Marta would have left two, and said so
            afterwards.
          </Sidenote>{" "}
          Rot goes on along the grain, where nobody sees it, and a piece that was cut out too short
          has to be cut out twice.
        </p>
      </>
    ),
  },
  {
    title: "Why larch",
    content: (
      <>
        <p>
          The old planks were larch, so the new ones are larch, and that is most of the answer. A
          hull swells and shrinks as one thing. A plank of another wood would do it at times of its
          own.
          <FootnoteRef id="oak">
            Old boats with one new plank of oak are known by the crack beside it. Marta keeps a list
            of them, and won't lend it.
          </FootnoteRef>
        </p>
        <p>
          We asked all the same. This is what the yard at Lower Quay had in March, for a board
          twenty-five millimetres thick and two hundred wide.
        </p>
        <Figure width="wide">
          <Table containerClassName="min-w-0" className="min-w-xl">
            <TableCaption className="sr-only">Five kinds of wood, by the board</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Wood</TableHead>
                <TableHead numeric>One cubic metre</TableHead>
                <TableHead numeric>Price a metre</TableHead>
                <TableHead numeric>Longest</TableHead>
                <TableHead>What we thought</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {boards.map(([wood, weight, price, length, thought]) => (
                <TableRow key={wood}>
                  <TableHead scope="row">{wood}</TableHead>
                  <TableCell numeric>{weight}</TableCell>
                  <TableCell numeric>{price}</TableCell>
                  <TableCell numeric>{length}</TableCell>
                  <TableCell>{thought}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <FigureCaption>
            The longer plank is 4.40 metres. In oak or sapele it would have needed a joint, and a
            joint is where the next piece like this one begins.
          </FigureCaption>
        </Figure>
        <p>Larch it was. We took three boards for two planks.</p>
      </>
    ),
  },
  {
    title: "A steam box made of drainpipe",
    content: (
      <>
        <p>
          Wood bends when it is hot and wet all the way through. The rule is an hour of steam for
          each inch that it is thick. Ours is three quarters of an inch, which makes forty-five
          minutes.
        </p>
        <p>
          The box is a piece of drainpipe, the orange kind that goes under roads, five metres long
          and wide enough for a cat. Rags close both ends. The steam comes from a wallpaper stripper
          that has never seen wallpaper. A thermometer through a hole in the middle says when the
          time begins to count: at 100&nbsp;°C, and not before.
          <FootnoteRef id="steam">
            Until 28 May it said 80&nbsp;°C here. Larch breaks at that, as a reader found out with a
            board of her own. We have sent her a new one.
          </FootnoteRef>
        </p>
        <p>
          The pipe goes soft at that heat, so it has to lie on a board for the whole of its length.
          Ours lay on two trestles at first. It has a bend in it now that isn't in the plan.
        </p>
        <Callout tone="warning" toneLabel="Take care:">
          <CalloutContent>
            Steam burns worse than water does. Wear leather gloves over woollen ones, stand beside
            the opening and never in front of it, and send the dog out.
          </CalloutContent>
        </Callout>
      </>
    ),
  },
  {
    title: "The first plank",
    content: (
      <>
        <p>
          Four minutes. That is how long larch stays soft once it is out of the box. After that it
          is a board again, in whatever shape you have got it to.
        </p>
        <p>
          So everything has to be ready before the rags come off: the clamps open and in a row, the
          wedges in a pocket, and somebody for every metre. We were three for four metres and forty,
          which is one too few. Noor came over from the kitchen and held the middle.
        </p>
        <Blockquote>
          <BlockquoteText>
            <p>Don't push it. Lean on it, as if you were waiting for a bus.</p>
          </BlockquoteText>
          <BlockquoteSource>Marta Ellingrud, who has bent some four hundred</BlockquoteSource>
        </Blockquote>
      </>
    ),
  },
  {
    title: "What went wrong",
    sub: true,
    content: (
      <p>
        It broke. Not loudly: there was a sound like a sheet being torn next door, and then a crack
        along the grain, two hands long, just where the bow begins to turn. It had started to rain,
        and we had taken the plank out after thirty-five minutes. So the third board had its moment.
        It got its forty-five minutes on the Thursday, went round like a belt, and has been quiet
        since.
      </p>
    ),
  },
  {
    title: "The second plank",
    content: (
      <>
        <p>
          This one sits lower and turns more, and we had slept badly over it. It went on at the
          first try, in three and a half minutes, and nobody said a word until the last clamp was
          on.
        </p>
        {pictured(
          "harbour",
          "A harbour with boats, a quay and houses behind it.",
          "Where she is going. From the barn it is two miles, all of them downhill.",
          true,
        )}
      </>
    ),
  },
  {
    title: "What went wrong",
    sub: true,
    content: (
      <p>
        We had drilled the holes for the nails before the steam. Wood that has been bent is a little
        longer on its outside than it was, by very little, and a hole that is out by very little is
        out. Nine of thirty-one had to be plugged and drilled again.
        <FootnoteRef id="plugs">
          The plugs are cut from the same board, with the grain the same way round. Set them in glue
          that has two parts, or the first winter takes them out again.
        </FootnoteRef>{" "}
        Bend first, then drill. It says so in every book, and now it says so here.
      </p>
    ),
  },
  {
    title: "The cutting plan",
    content: (
      <>
        <p>
          If you have a boat like her, this may save you a board. It is what we gave to the saw,
          with all lengths in millimetres. <code>spare</code> is what we cut too much on purpose.
        </p>
        <CodeBlock code={plan} language="json" className="mt-6" />
        <p>
          Saw along the outer edge of the pencil line. Taking more away is easier than the other
          thing.
        </p>
      </>
    ),
  },
  {
    title: "What it came to",
    content: (
      <>
        <p>
          Three boards of larch, fifteen metres in all, were 210 pounds. Sixty-two copper nails, and
          ten for the floor, were 19. The wallpaper stripper was 30. The drainpipe was a present
          from the people who mend the coast road. That makes 259 pounds, and four Saturdays.
        </p>
        <p>
          A yard would have asked for about 900, and would have been right to. It would also have
          needed only two boards.
        </p>
        <p>
          She has twenty-two planks again. What she doesn't have is water. A hull that has been dry
          for so long will leak like a basket, and has to be left alone while it does. That is the
          next part, and the last.
        </p>
      </>
    ),
  },
];

export interface ArticleCorrection {
  date: PlainDate;
  /** What it said, and what is right. */
  text: ReactNode;
}
/** What had to be put right, the newest first. It stands at the foot, and a link beside the title leads there. */
export const corrections: readonly ArticleCorrection[] = [
  {
    date: "2026-05-28",
    text: "This piece gave the steam box 80\u00a0°C. It needs 100, or the larch breaks. Marta had told us so before we printed it.",
  },
];

export interface ArticleNeighbour {
  title: string;
  href: string;
  /** Which it is, such as "Part 3". */
  label: string;
}
/** The part before this one and the part after it, or `null`. */
export const previous: ArticleNeighbour | null = {
  label: "Part 3",
  title: "Drying a hull slowly enough that nothing splits",
  href: "#drying-a-hull-slowly-enough-that-nothing-splits",
};
export const next: ArticleNeighbour | null = {
  label: "Part 5",
  title: "Back in the water",
  href: "#back-in-the-water",
};
