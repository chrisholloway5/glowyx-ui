import { day, money, orchard, pressing, trees } from "../../content/orchard";
import { site } from "../../content/site";

/** An answer that was written beforehand. Everything it says stands in content/papers.ts, or is common knowledge. */
export interface Prepared {
  id: string;
  /** The question that it was written for. */
  ask: string;
  /** Words of other questions that it fits, too. All of one group have to be there. */
  words: readonly (readonly string[])[];
  /** What a conversation is called that begins with it. */
  title: string;
  thought?: string;
  /** The passages it stands on, by paper and place. The first one is `[^1]`. */
  read: readonly (readonly [paper: string, at: string])[];
  text: string;
  /** What comes when it is asked for once more. */
  again?: string;
  /** A file that it offers to save. */
  saves?: { name: string; text: string };
}

const { crate, juice, heat, price, days, hours, members, share } = orchard;
const ours = pressing(42);
const number = new Intl.NumberFormat("en-GB").format;
const picked = trees.filter(({ kind }) => kind !== "plum");

const plan = `# Picking plan

${picked
  .map(
    ({ name, trees: count, from, keeps }) =>
      `- **${from}:** ${name}, ${count} trees. Keeps ${keeps}.`,
  )
  .join("\n")}

Go through the trees twice, a week apart: the outside of the crown is ripe first.
`;

export const answers: readonly Prepared[] = [
  {
    id: "juice",
    ask: "How much juice will our 42 crates give, and what does it cost to press them?",
    words: [
      ["juice", "crate"],
      ["juice", "crates"],
      ["cost", "press"],
    ],
    title: "Juice from 42 crates",
    thought: `42 crates. The handbook says what a crate weighs and gives, the price list what a litre costs. They say "our", so members' prices. Bottles of ${orchard.bottle} litres, rounded down. Then press and glass apart, since they may have bottles of their own.`,
    read: [
      ["pressing", "yield"],
      ["prices", "prices"],
      ["pressing", "keeping"],
    ],
    text: `Count on **about ${ours.litres} litres**, which fills ${ours.bottles} bottles. At the members' price that comes to **${money(ours.all)}**.

| | How it is worked out | Result |
| --- | --- | ---: |
| Apples | 42 crates of ${crate} kg[^1] | ${number(ours.kilos)} kg |
| Juice | 42 crates, ${juice} litres each[^1] | ${ours.litres} litres |
| Bottles | ${orchard.bottle} litres each | ${ours.bottles} |
| Pressing | ${money(price.member)} a litre[^2] | ${money(ours.press)} |
| Glass and caps | ${money(price.bottle)} a bottle[^2] | ${money(ours.glass)} |
| **Together** | | **${money(ours.all)}** |

That is ${money(ours.all / ours.bottles)} for each bottle. With bottles of your own, only the ${money(ours.press)} for pressing are left.

Two things can move the figure:

- **The apples.** Early ones give a little less, and those that have lain for two weeks a little more.[^1] Between ${Math.round(ours.litres * 0.93)} and ${Math.round(ours.litres * 1.07)} litres is what I would plan with.
- **The heating.** It is included in the price, and takes most of the day: the juice has to reach ${heat.degrees} °C and stay there for ${heat.minutes} minutes.[^3]`,
    again: `About **${ours.litres} litres**, so ${ours.bottles} bottles, for **${money(ours.all)}**: ${money(ours.press)} to press them[^2] and ${money(ours.glass)} for glass and caps.

It follows from ${juice} litres a crate.[^1] Heating is included.`,
  },
  {
    id: "evening",
    ask: "What do we have to get ready the evening before?",
    words: [
      ["evening", "before"],
      ["get", "ready", "pressing"],
    ],
    title: "The evening before pressing",
    read: [["pressing", "evening-before"]],
    text: `Five things, and about an hour for two people:[^1]

1. Bring all crates **into the shed**, so that nobody carries wet ones in the morning.
2. Lay out the **press cloths** and soak them. A dry cloth drinks the first litre.
3. Rinse the mill, the press and the tank with drinking water.
4. Count **bottles and caps**, and add ten of each: for our 42 crates that makes ${ours.bottles + 10}.
5. Put up the table, the scales and the paper for the log.

Fill the water bath as well. It takes longest to get warm.`,
  },
  {
    id: "rest",
    ask: "How long can the apples lie before we press them?",
    words: [
      ["long", "lie"],
      ["long", "wait", "press"],
    ],
    title: "How long apples may lie",
    read: [
      ["pressing", "rest"],
      ["trees", "varieties"],
    ],
    text: `That depends on when they were picked.

- **Early apples**, such as Discovery and James Grieve: a few days. After that they turn floury and block the mill.[^1]
- **Late apples**, such as Bramley and Ashmead's Kernel: one to three weeks. They get sweeter in that time and give their juice more easily.[^1]

Lay them in one or two layers, cool and with air around them. The register says how long each variety keeps.[^2]`,
  },
  {
    id: "windfalls",
    ask: "Can we use windfalls?",
    words: [["windfall"], ["windfalls"], ["fallen", "apples"]],
    title: "Windfalls in the juice",
    read: [
      ["pressing", "apples"],
      ["minutes", "lower-meadow"],
    ],
    text: `Yes, if they are sound and are pressed **on the day they fall**.[^1] Three rules go with that:

- Cut out bruises, and throw an apple with **mould or rot away whole**. What the mould makes is in the rest of the apple too, and heating doesn't take it out.[^1]
- Take none from the lower meadow while the sheep are on it.[^1] They move behind the hedge on 20 September.[^2]
- Wash them twice, and heat the juice.`,
  },
  {
    id: "mixing",
    ask: "Which varieties do we mix, so that it doesn't get too sweet?",
    words: [["mix"], ["mixture"], ["too", "sweet"]],
    title: "Mixing sweet and sharp",
    thought:
      "The handbook gives one part of sharp to three of sweet. Which of ours are sharp? The register has the taste. Leave out Kingston Black, that is for cider, and Discovery, which is over by October.",
    read: [
      ["pressing", "mixing"],
      ["trees", "varieties"],
    ],
    text: `Begin with **one part of sharp apples to three parts of sweet ones**.[^1] Of what is ripe in October, that means:[^2]

| Part | Variety | What it brings |
| --- | --- | --- |
| 2 | Egremont Russet | Sweet, with something of nuts |
| 1 | Ashmead's Kernel | Sweet and sharp at once, a strong smell |
| 1 | Bramley's Seedling | Very sharp |

For 42 crates that is 21, 10 or 11, and 10 or 11.

Press a jug of it first and let three people taste. If it pulls the mouth together, take one crate of Bramley out for each ten. Leave Kingston Black for the cider: its tannin makes a juice bitter.`,
    again: `Two parts of **Egremont Russet**, one of **Ashmead's Kernel**, one of **Bramley**.[^2] That is one part of sharp apples to three of sweet ones, as the handbook has it.[^1] Taste a jug before you press the rest.`,
  },
  {
    id: "brown",
    ask: "The juice turns brown at once. Is it spoiled?",
    words: [["brown"]],
    title: "Why juice turns brown",
    read: [["pressing", "colour"]],
    text: `No. Air has got to it, that is all. The look changes, and the taste hardly does.[^1]

If you want it pale, stir **one gram of ascorbic acid into ten litres** right under the press.[^1] That is vitamin C, and any pharmacy has it. Later it doesn't help any more: what is brown stays brown.

Spoiled juice shows itself in other ways: it smells of vinegar or yeast, or it foams.`,
  },
  {
    id: "keeping",
    ask: "How do we make it keep until next summer?",
    words: [["keep", "juice"], ["keep", "summer"], ["pasteurise"], ["heat", "bottles"]],
    title: "Juice that keeps for a year",
    read: [["pressing", "keeping"]],
    text: `Heat it in the bottle. Nothing else we have in the shed keeps it for so long.

1. Fill the bottles to **two fingers below the rim**. Juice needs room when it gets warm.
2. Stand them in the water bath and put the thermometer into the **middle bottle**, which gets warm last.
3. At **${heat.degrees} °C** start the clock, and hold it for **${heat.minutes} minutes**.
4. Close them hot, and lay them on their side for five minutes. That heats the caps as well.
5. Let them cool standing apart from each other, and write the day on them.

Dark and cool, they last for a year. An open one goes into the fridge and is drunk within a week.[^1]

> Without heating, fresh juice is good for two or three days in the fridge. After that it begins to ferment, and a closed bottle can burst.`,
  },
  {
    id: "rota",
    ask: "Make a rota for eight people, from eight to four.",
    words: [["rota"], ["shifts"], ["schedule", "people"]],
    title: "A rota for eight people",
    thought:
      "Eight people, eight hours. Jobs: washing, mill, press, filling, water bath, log. The press needs two. Nobody should stand at the mill all day, so change every two hours. Cleaning takes everybody at the end.",
    read: [["pressing", "cleaning"]],
    text: `Four stretches of two hours, in pairs. Everybody has each job once, so nobody stands in cold water all day.

| Time | Wash and sort | Mill and press | Fill bottles | Water bath and log |
| --- | --- | --- | --- | --- |
| 8 to 10 | A and B | C and D | E and F | G and H |
| 10 to 12 | G and H | A and B | C and D | E and F |
| 12 to 2 | E and F | G and H | A and B | C and D |
| 2 to 4 | C and D | E and F | G and H | A and B |

- The last crate goes into the mill **at three**. The hour after that belongs to the cleaning, which can't wait until the next day.[^1]
- For lunch, one of each pair goes at a time.
- Put somebody who has done it before at the water bath from 8 to 10. What goes wrong there goes wrong for the whole day.`,
  },
  {
    id: "script",
    ask: "Write a script that adds up the log of the day.",
    words: [["script"], ["python"], ["program", "log"]],
    title: "A script for the pressing log",
    thought:
      "A CSV with who, crates, litres. Sum by member, then the total, and a warning where a crate gives far too little or too much, as that is most often a slip of the pen. Standard library only, so it runs anywhere.",
    read: [
      ["pressing", "yield"],
      ["prices", "prices"],
    ],
    text: `This one reads the log as a CSV file, adds up what each member brought, and points to lines that can't be right. It needs Python 3 and nothing else.

\`\`\`python
import csv
import sys
from collections import defaultdict

LITRES_PER_CRATE = ${juice}
PRICE = ${price.member.toFixed(2)}  # pounds for a litre, members


def read(path):
    with open(path, newline="", encoding="utf-8") as file:
        for number, row in enumerate(csv.DictReader(file), start=2):
            yield number, row["member"].strip(), int(row["crates"]), float(row["litres"])


def main(path):
    totals = defaultdict(lambda: [0, 0.0])
    for number, member, crates, litres in read(path):
        totals[member][0] += crates
        totals[member][1] += litres
        expected = crates * LITRES_PER_CRATE
        if not 0.7 * expected <= litres <= 1.3 * expected:
            print(f"Line {number}: {litres} litres from {crates} crates?", file=sys.stderr)

    for member, (crates, litres) in sorted(totals.items()):
        print(f"{member:20} {crates:4} crates {litres:7.1f} l  £{litres * PRICE:7.2f}")
    print(f"{'Together':20} {sum(c for c, _ in totals.values()):4} crates")


if __name__ == "__main__":
    main(sys.argv[1])
\`\`\`

The first line of the file names the columns:

\`\`\`text
member,crates,litres
Oona,6,55.5
Bertram,4,34
\`\`\`

Save the script as \`log.py\` and run \`python log.py day.csv\`. It takes ${juice} litres a crate[^1] as what is usual, and the members' price.[^2] A line is reported when it is off by more than 30 %.`,
    again: `If you only need the sum, a single line does:

\`\`\`bash
awk -F, 'NR > 1 { crates += $2; litres += $3 } END { print crates, "crates,", litres, "litres" }' day.csv
\`\`\`

It takes the second column as crates and the third as litres, and leaves out the first line. For a sum by member, ask me for the longer one.`,
  },
  {
    id: "sheet",
    ask: "And if we do it in a spreadsheet?",
    words: [["spreadsheet"], ["formula"]],
    title: "The log in a spreadsheet",
    read: [["prices", "prices"]],
    text: `Then two formulas are enough. With names in column A, crates in B and litres in C, put a list of the members into column E and this beside it:

\`\`\`text
=SUMIF(A:A, E2, C:C)
\`\`\`

That adds up the litres of whoever stands in E2. What they pay is the next column:

\`\`\`text
=F2 * ${price.member.toFixed(2)}
\`\`\`

${money(price.member)} is the members' price for a litre.[^1] Draw both down along the list.`,
  },
  {
    id: "pomace",
    ask: "What do we do with what is left in the press?",
    words: [["pomace"], ["left", "press"]],
    title: "What to do with pomace",
    read: [["pressing", "pomace"]],
    text: `There will be about **${number(42 * 5)} kg** of it: some 5 kg for each crate.[^1]

- **Compost:** in thin layers, with straw between them. A thick layer turns sour and smells through the whole village.
- **The sheep:** a bucket a day for all of them together, no more.[^1]
- **Whoever bakes** can dry a tray of it and mix it into bread, a handful for each loaf.

Take it out on the same day. It warms up by itself overnight, and then the wasps come.`,
  },
  {
    id: "cleaning",
    ask: "In which order do we clean the press?",
    words: [["clean"], ["cleaning"]],
    title: "Cleaning the press",
    read: [["pressing", "cleaning"]],
    text: `At once, before anything dries, and in this order:[^1]

1. **Cold water**, to get the pulp off. Warm water would make it stick.
2. **Warm water with washing soda**, and a brush for the mill.
3. **Clear water**, until it runs off without a taste.
4. Boil the cloths **without soap**, or the next juice tastes of it.

Leave everything open to dry. A closed tank smells within two days.`,
  },
  {
    id: "invitation",
    ask: "Write a short invitation to the members.",
    words: [["invitation"], ["invite"]],
    title: "Invitation to the pressing day",
    read: [
      ["prices", "days"],
      ["members", "harvest"],
    ],
    text: `Here is one that fits on a card:

> **We press on Saturday, ${day(days[0])}**
>
> The shed opens at eight, and the last crate goes in at three. We need hands for washing, pressing and filling, two hours each. Bring rubber boots, and a jug for what you want to drink on the spot.
>
> What comes out is shared in equal parts at the end of the day. Soup is at half past twelve.
>
> Tell us by Wednesday whether you come: ${site.email}

The day is the first of the ${days.length} on which the press runs,[^1] and the equal parts are what the handbook says.[^2] The soup I have made up. Take it out if nobody cooks.`,
  },
  {
    id: "forgotten",
    ask: "What have we forgotten?",
    words: [["forgotten"], ["forget"], ["checklist"]],
    title: "What is easily forgotten",
    read: [
      ["pressing", "keeping"],
      ["members", "keys"],
    ],
    text: `From what we have gone through, these are still open:

- **A second thermometer.** Everything hangs on the ${heat.degrees} °C,[^1] and one that is broken shows it too late.
- **New caps.** Used ones often don't close tightly after the heating.
- **The key to the shed.** It hangs in the box beside the door, and somebody has to know the code.[^2]
- **Something to write on the bottles with** that holds on wet glass.
- **Plasters.** The knives for the bruises are sharp.
- **Somebody for Sunday,** who carries the cooled bottles down to the cellar.`,
  },
  {
    id: "plan",
    ask: "Which trees do we pick first? Write me a picking plan that I can print.",
    words: [
      ["picking", "plan"],
      ["pick", "first"],
      ["when", "pick"],
    ],
    title: "Picking plan",
    thought:
      "Order by the picking time in the register. Leave out the plums, they are picked every other day for the kitchen. They want to print it, so offer it as a file. Saving needs their leave.",
    read: [
      ["trees", "varieties"],
      ["trees", "ripe"],
    ],
    text: `Discovery comes first, from ${trees[0]?.from}, and Kingston Black last. In the order of the register:[^1]

| Pick from | Variety | Trees | Keeps |
| --- | --- | ---: | --- |
${picked.map(({ name, trees: count, from, keeps }) => `| ${from} | ${name} | ${count} | ${keeps} |`).join("\n")}

The days are those of an ordinary year. A warm summer brings them forward by a week or more, so lift an apple in your palm before you begin: a ripe one comes off with its stalk.[^2]

I can put this into a file, so that you can print it.`,
    saves: { name: "Picking plan.md", text: plan },
  },
  {
    id: "plums",
    ask: "Why are plums pruned in summer and not in winter?",
    words: [["plum"], ["plums"], ["silver", "leaf"], ["cherries"]],
    title: "Why plums are pruned in summer",
    read: [
      ["year", "summer-pruning"],
      ["year", "winter-pruning"],
    ],
    text: `Because of **silver leaf**, a fungus. Its spores fly in the wet half of the year and get into fresh cuts, and in winter a plum closes its wounds too slowly to keep them out.[^1]

So plums and cherries are cut between June and August, in dry weather, and after picking at the latest.[^1] Apples and pears don't mind: they are pruned while they have no leaves.[^2]

You see that a tree has it when its leaves get a silver sheen. Cut back until the wood shows no brown stain any more, burn what you have cut off, and clean the saw before the next tree.`,
    again: `A fungus called **silver leaf** gets into the cuts in winter. In summer they close before it can.[^1] So prune plums from June to August, on a dry day.`,
  },
  {
    id: "year",
    ask: "Explain the whole orchard year to somebody who is new here.",
    words: [
      ["orchard", "year"],
      ["whole", "year"],
      ["calendar"],
      ["new", "here"],
      ["new", "member"],
    ],
    title: "The orchard year for a newcomer",
    thought:
      "Somebody new, so no words of the trade without saying what they mean. Go by seasons and not by tasks. Say why each thing is done when it is done, since that is what one can't see. The year begins in November here, when the leaves are down. Close with what a newcomer can do in the first weeks.",
    read: [
      ["year", "winter-pruning"],
      ["year", "planting"],
      ["year", "grafting"],
      ["year", "moth"],
      ["year", "thinning"],
      ["year", "summer-pruning"],
      ["year", "autumn"],
      ["year", "mowing"],
      ["trees", "varieties"],
      ["members", "share"],
    ],
    text: `Welcome. An orchard has a rhythm that is easy to learn, because nearly every job has one season in which it is right and three in which it does harm. Here is the year as we live it, from the day the leaves are down.

## November: the trees go to sleep

When the leaves have fallen, the sap has gone back into the roots. A tree that sleeps can be moved, cut and dug up without noticing much. That is why winter is so full of work, although it looks as if nothing happened.

It begins with **planting**. Trees come with bare roots, wrapped in a wet sack, and go into the ground as soon as it is neither frozen nor soaked.[^2] Three things matter, and all of them are done wrong now and then:

- The knobbly place low on the trunk, where the variety was grafted onto its root, stays **a hand's width above the ground**. If it is buried, the variety makes roots of its own and grows far too large.
- Each tree gets a stake and a **guard against hares and voles**. In a hard winter they eat the bark all the way round, and then the tree dies in spring.
- Two cans of water, **also when it rains**. That is less for the drink than for the earth, which closes round the roots.

## December to February: pruning

Now you see the bones of a tree. Apples and pears are pruned on dry days without hard frost, in this order:[^1]

1. What is dead, broken or sick.
2. What crosses or rubs.
3. What takes the light from the middle.

Then stop and walk round the tree. **Never more than a quarter of the crown in one winter.** A tree that loses more answers with a thicket of upright shoots, and you have twice the work a year later. An old gardener's rule says that a pigeon should be able to fly through the crown without touching it.

Plums and cherries are left alone now. Why, comes in the summer.

In January, thin shoots of last year are cut from the best trees and laid into damp sand in the cold store. They are called scions, and wait there for the spring.

## March and April: grafting, and blossom

An apple grown from a pip is never the apple that it came from. Whoever wants a second Ashmead's Kernel has to take a piece of the first and let it grow onto another root. That is **grafting**, and it is done when the sap rises and the bark comes off easily.[^3] You cut both at a slant, lay them against each other so that the green layers under the bark meet, and tie them up. In three weeks you know whether it has worked.

Then the trees flower, the plums first and the apples last. For two weeks nobody does anything except look at the thermometer. A night with three degrees of frost in the open blossom can take the harvest of a whole year.

## May and June: what stays, and what goes

In the middle of May we hang up **traps for the codling moth**, one for every three or four trees.[^4] Its caterpillar is the worm in the apple. The traps catch only the males, so they cure nothing. They tell us when the moths fly, and so when it is worth doing something.

In June a tree throws off part of its small apples by itself. We help it: **one apple is left in each cluster**, a hand apart from the next.[^5] It hurts to see hundreds of them in the grass, and it is right twice over. What stays gets larger, and the tree has strength left to make the blossom of next year, which it does now, in the middle of summer. One that carries too much this year carries nothing the next.

The meadow is mown at the end of June for the first time, with a strip left standing for the insects.[^8]

## July and August: plums, and the first apples

Now it is the turn of the plums and cherries. They are pruned in **summer**, because in winter a fungus called silver leaf gets into the cuts.[^6] In warm, dry weather the wounds close in time.

And picking begins. First ${trees[0]?.name}, from ${trees[0]?.from}, a small red apple that tastes of strawberries and is floury a fortnight later. A week on, the Victoria plums, which have to be picked every other day.

How do you know that an apple is ripe? **Lift it in your palm and turn it a little.** If it comes off with its stalk, it wants to. If you have to pull, come back in a week.

## September to early November: everything at once

These are the weeks for which we do all the rest.[^7] What ripens when stands in the tree register:[^9]

| From | Variety | What becomes of it |
| --- | --- | --- |
${trees
  .slice(2)
  .map(({ from, name, use }) => `| ${from} | ${name} | ${use} |`)
  .join("\n")}

There are three ways for an apple. The best go into the **store**, at 3 to 4 °C, where somebody looks through them every week: one that rots infects its neighbours, and that saying is simply true. What has a bruise or is too small goes to the **press**, which runs on ${days.length} Saturdays from ${day(days[0])}. The rest goes to the sheep.

Pressing days are the best way to get to know everybody. They are wet, loud and sticky, and there is soup.

## What is asked of you

A share costs ${money(share)} a year and comes with **${hours} hours of work**.[^10] That is less than it sounds: two mornings of picking and one pressing day. Whoever can't work says so, and one of the other ${members - 1} takes the hours over. Nobody is asked why.

For the first weeks I would do this:

- **Come once without a task,** and walk along the rows with the register in your hand. After an hour you know eight varieties.
- **Prune beside somebody** who has done it for years. Nobody learns it from a page like this one.
- **Take on one tree.** Whoever looks after a young one for three years may give it a name.

## The year in one breath

Plant in November. Prune apples in winter. Graft when the sap rises. Hold your breath while it flowers. Thin in June. Prune plums in summer. Pick from August on. Press in October. Then the leaves come down, and it begins again.`,
    again: `In one paragraph: we **plant** from November on,[^2] **prune** apples and pears in winter,[^1] **graft** in March and April,[^3] hang up traps for the moth in May,[^4] **thin** the small apples in June,[^5] prune plums in summer,[^6] and **pick, press and store** from August to November.[^7]

If you want to know one of these months better, ask me for it by name.`,
  },
  {
    id: "letter",
    ask: "Help me answer the council about the footpath along our hedge. Be friendly, but firm.",
    words: [["council"], ["footpath"], ["letter"]],
    title: "Letter about the footpath",
    read: [["members", "meetings"]],
    text: `Here is a draft. What stands in square brackets I don't know.

> Dear [name],
>
> thank you for your letter of [date] about the footpath along our hedge.
>
> We are glad that people walk there, and we want the path to stay open. The hedge is cut back twice a year, and we will do it once more before the end of [month], so that two people can pass each other.
>
> What we can't agree to is to move the hedge. It keeps the wind from the young trees and has nests in it from March to August. If the path has to be wider, we would like to walk along it with you and look at the other side.
>
> With kind regards
> [your name], for the members of ${site.name}

If you promise work that costs more than £500, the members have to agree first. They meet again in March.[^1]`,
  },
  {
    id: "moths",
    ask: "How many moth traps do we need for our apple trees?",
    words: [["moth"], ["moths"], ["traps"]],
    title: "Moth traps for the apple trees",
    read: [
      ["year", "moth"],
      ["trees", "varieties"],
    ],
    text: `**Between ${Math.ceil(appleTrees() / 4)} and ${Math.ceil(appleTrees() / 3)}.** We have ${appleTrees()} apple trees,[^2] and one trap is right for every three or four of them.[^1]

Hang them into the upper third of the crowns in the middle of May.[^1] They catch the males alone, so they show you when the moths fly and don't rid you of them.`,
  },
];

function appleTrees() {
  return trees.filter(({ kind }) => kind === "apple").reduce((sum, each) => sum + each.trees, 0);
}

/** The one that was written for this question, or for one like it. */
export function preparedFor(question: string): Prepared | undefined {
  const plain = question.trim().toLowerCase();
  const exact = answers.find(({ ask }) => ask.toLowerCase() === plain);
  if (exact) return exact;
  const words = new Set(plain.match(/[\p{L}\p{N}]+/gu));
  return answers.find((each) => each.words.some((group) => group.every((word) => words.has(word))));
}
