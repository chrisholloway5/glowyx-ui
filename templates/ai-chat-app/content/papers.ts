import type { Paper } from "../lib/types";
import { day, money, orchard, trees } from "./orchard";

/*
 * What the assistant knows: the papers of the orchard. The page Files shows them, and an answer points to a passage
 * by the paper's `id` and the passage's `at`. Tabbershaw is invented, and so is all that is said here about it.
 */

const { crate, juice, price, heat, least } = orchard;
const table = (head: readonly string[], rows: readonly (readonly (string | number)[])[]) =>
  [head, head.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`).join("\n");

export const papers: readonly Paper[] = [
  {
    id: "pressing",
    name: "Pressing day handbook.md",
    about: "From the crate to the bottle that keeps",
    passages: [
      {
        at: "yield",
        heading: "What a crate gives",
        text: `A full crate weighs ${crate} kg and gives about ${juice} litres of juice, so ${(juice / crate) * 10} litres from every 10 kg. Early apples give a little less, and apples that have lain for two weeks a little more.`,
      },
      {
        at: "apples",
        heading: "Which apples go in",
        text: "Only sound apples go into the mill. A bruise can be cut out. An apple with mould or rot is thrown away whole, since what the mould makes is in the rest of the apple too, and heating doesn't take it out. Windfalls are used on the day they fall, and never from the lower meadow while the sheep are on it.",
      },
      {
        at: "rest",
        heading: "Letting them rest",
        text: "Late apples get sweeter and give their juice more easily when they have lain for one to three weeks, in one or two layers, cool and with air around them. Press Discovery and James Grieve within a few days: they turn soft and floury.",
      },
      {
        at: "evening-before",
        heading: "The evening before",
        text: "Bring the crates into the shed. Lay out the press cloths and soak them. Rinse the mill, the press and the tank with drinking water. Count the bottles and the caps, and add ten of each. Put up the table, the scales and the paper for the log.",
      },
      {
        at: "mixing",
        heading: "Mixing",
        text: "A juice of sweet apples alone tastes flat. One part of sharp apples to three parts of sweet ones is a good beginning. Press a small jug first, taste it, and then decide.",
      },
      {
        at: "colour",
        heading: "Why it turns brown",
        text: "Juice turns brown when air gets to it. That changes the look and hardly the taste. A gram of ascorbic acid, which is vitamin C, in ten litres keeps it pale if it goes in right under the press.",
      },
      {
        at: "keeping",
        heading: "Making it keep",
        text: `Fill the bottles to two fingers below the rim, heat them in the water bath until the juice in the middle one has ${heat.degrees} °C, and keep it there for ${heat.minutes} minutes. Close them hot and lay them on their side for five minutes, so that the caps are heated too. Kept dark and cool, the juice lasts for a year. An opened bottle goes into the fridge and is drunk within a week.`,
      },
      {
        at: "cleaning",
        heading: "Cleaning",
        text: "Clean the mill and the press at once, before anything dries. Cold water first, then warm water with washing soda, then clear water. The cloths are boiled without soap, or the next juice tastes of it. Leave everything open to dry.",
      },
      {
        at: "pomace",
        heading: "What is left in the press",
        text: "Of a crate, some 5 kg of pomace are left. It goes onto the compost in thin layers with straw between them, as a thick one turns sour. The sheep may have a bucket a day, no more.",
      },
    ],
  },
  {
    id: "trees",
    name: "Tree register 2026.csv",
    about: "Every variety, with its trees and its time",
    passages: [
      {
        at: "varieties",
        heading: "Varieties, trees and picking time",
        text: table(
          ["Variety", "Kind", "Trees", "Pick from", "Keeps", "Used for", "Taste"],
          trees.map((each) => [
            each.name,
            each.kind,
            each.trees,
            each.from,
            each.keeps,
            each.use,
            each.taste,
          ]),
        ),
      },
      {
        at: "ripe",
        heading: "How to tell that an apple is ripe",
        text: "Lift it in the palm and turn it a little. A ripe apple comes off with its stalk. Cut one open: the pips are brown. The dates in the register are those of an ordinary year, and a warm summer brings them forward by a week or more.",
      },
    ],
  },
  {
    id: "year",
    name: "The orchard year.md",
    about: "What is done in which month, and why then",
    passages: [
      {
        at: "winter-pruning",
        heading: "December to February: pruning apples and pears",
        text: "Apples and pears are pruned while they have no leaves, on a dry day without hard frost. First what is dead, broken or sick, then what crosses, then what shades the middle. Never take more than a quarter of the crown in one winter, or the tree answers with a thicket of shoots.",
      },
      {
        at: "planting",
        heading: "November to March: planting",
        text: "Trees with bare roots are planted while they sleep and the ground is neither frozen nor wet. The place of the graft stays a hand's width above the ground. Each new tree gets a stake, a guard against hares and voles, and two cans of water, also when it rains.",
      },
      {
        at: "grafting",
        heading: "March and April: grafting",
        text: "The scions are cut in January and wait in damp sand in the cold store. They are grafted when the sap rises and the bark comes off easily.",
      },
      {
        at: "moth",
        heading: "May: traps for the codling moth",
        text: "One trap for every three or four trees hangs in the upper third of the crown from the middle of May. It catches the males and tells us when the moths fly. It is no cure by itself.",
      },
      {
        at: "thinning",
        heading: "June: thinning",
        text: "After the June drop one apple is left in each cluster, a hand apart from the next. The others are taken off by the end of the month. The rest gets larger, and the tree also bears next year.",
      },
      {
        at: "summer-pruning",
        heading: "June to August: pruning plums and cherries",
        text: "Plums and cherries are pruned in summer, in dry weather and after picking at the latest. In winter the spores of silver leaf, a fungus, get into the wounds, which then close too slowly. A tree that has it shows leaves with a silver sheen, and often dies.",
      },
      {
        at: "autumn",
        heading: "August to November: picking, pressing, storing",
        text: `Picking begins with Discovery in August and ends with Kingston Black in the autumn storms. The press runs on ${orchard.days.length} Saturdays, from ${day(orchard.days[0])} to ${day("2026-10-31")}. What is stored lies in the cold store at 3 to 4 °C, and is looked through every week.`,
      },
      {
        at: "mowing",
        heading: "The meadow",
        text: "The meadow is mown twice, at the end of June and at the end of August, and a strip stays each time for the insects. A circle of a metre round each young tree is kept free of grass.",
      },
    ],
  },
  {
    id: "members",
    name: "Members' handbook.md",
    about: "Shares, hours, keys and who decides",
    passages: [
      {
        at: "share",
        heading: "A share",
        text: `The orchard has ${orchard.members} members. A share costs ${money(orchard.share)} a year and comes with ${orchard.hours} hours of work. Whoever can't work says so, and somebody else takes the hours over. Nobody is asked why.`,
      },
      {
        at: "harvest",
        heading: "Who gets what",
        text: "What is picked together is shared in equal parts at the shed. Beside that, each member may pick a basket a week for the kitchen, from the trees with a green ribbon.",
      },
      {
        at: "keys",
        heading: "Keys and tools",
        text: "The key to the shed hangs in the box beside its door, and the code changes in January. Ladders are used by two people, one of whom holds. Saws are cleaned with spirit from one tree to the next.",
      },
      {
        at: "meetings",
        heading: "Meetings",
        text: "The members meet in March and in September. Everybody has one vote, also with two shares. What costs more than £500 is decided there.",
      },
    ],
  },
  {
    id: "prices",
    name: "Pressing for guests 2026.md",
    about: "Prices, days and how to book",
    passages: [
      {
        at: "prices",
        heading: "Prices",
        text: `${table(
          ["", "Members", "Guests"],
          [
            ["Pressing, a litre", money(price.member), money(price.guest)],
            ["Bottle of 0.75 litres with cap", money(price.bottle), money(price.bottle)],
          ],
        )}\n\nHeating the bottles is included.`,
      },
      {
        at: "days",
        heading: "Days",
        text: `The press runs on these Saturdays in 2026, from eight to four: ${orchard.days.map(day).join(", ")}. Members have the mornings.`,
      },
      {
        at: "bring",
        heading: "What to bring",
        text: `At least ${least} crates, which is ${least * crate} kg: less than that doesn't fill the press. The apples are washed and sound. Whoever brings their own bottles brings them clean, with caps that are new.`,
      },
    ],
  },
  {
    id: "minutes",
    name: "Minutes, September 2026.md",
    about: "What the members decided",
    passages: [
      {
        at: "press-cloths",
        heading: "New cloths for the press",
        text: "Six new press cloths are bought for £84. The old ones are kept for the first pressing, which is always the dirtiest.",
      },
      {
        at: "lower-meadow",
        heading: "The lower meadow",
        text: "The sheep stay on the lower meadow until 20 September and then move behind the hedge, so that the late apples can be picked up there.",
      },
      {
        at: "new-trees",
        heading: "New trees",
        text: "Nine trees are planted in November: four Ashmead's Kernel, three Conference and two Victoria. Whoever has looked after a tree for its first three years may give it a name.",
      },
    ],
  },
];

/** Stops the build where an answer points to a passage that isn't there. */
export function passage(paperId: string, at: string) {
  const paper = papers.find(({ id }) => id === paperId);
  const found = paper?.passages.find((each) => each.at === at);
  if (!paper || !found) throw new Error(`content/papers.ts has no passage "${at}" in "${paperId}"`);
  return { paper, ...found };
}
