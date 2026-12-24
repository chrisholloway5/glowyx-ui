import {
  CardContent,
  CardDescription,
  CardTitle,
  ExpandingCard,
  ExpandingCardClose,
  ExpandingCardContent,
  ExpandingCardPreview,
  ExpandingCardShared,
  ExpandingCardTitle,
  ExpandingCardTrigger,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: src="/stories/ferry.jpg". */
const draw = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">${shapes}</svg>`,
  )}`;

const stories = [
  {
    title: "The last ferry of the day",
    lead: "Eleven minutes across, and everybody knows your name.",
    alt: "A small white ferry on a dark blue strait at dusk",
    picture: draw(
      '<path fill="#f2b38a" d="M0 0h800v600H0z"/><path fill="#d97b6c" d="M0 190h800v170H0z"/><path fill="#33406b" d="M0 330l180-60 210 50 190-70 220 60v80H0z"/><path fill="#1f2b52" d="M0 380h800v220H0z"/><path fill="#f7efe2" d="M250 400h310l-40 60H290z"/><path fill="#f7efe2" d="M310 350h180v50H310z"/><path fill="#ffd27a" d="M326 364h24v20h-24zM366 364h24v20h-24zM406 364h24v20h-24zM446 364h24v20h-24z"/><path fill="#c4483d" d="M380 300h44v50h-44z"/><path stroke="#5a6aa3" stroke-width="6" d="M120 500h160M420 530h220M560 480h120"/>',
    ),
    text: [
      "At ten past nine Runa casts off with four cars, two bicycles and a crate of rhubarb. She has made the crossing for nineteen years and still looks up when the lighthouse comes round the point.",
      "The bridge will open in two summers. Until then the timetable on the quay is written in chalk, and whoever is late only has to ring the bell.",
    ],
  },
  {
    title: "Bread from a borrowed oven",
    lead: "One street, nine families, forty loaves on a Saturday.",
    alt: "Three round loaves in front of a glowing brick oven",
    picture: draw(
      '<path fill="#5b3a2e" d="M0 0h800v600H0z"/><path fill="#8a5a44" d="M80 60h640v440H80z"/><path fill="#2b1a16" d="M210 430V270c0-110 80-170 190-170s190 60 190 170v160z"/><path fill="#f08a3c" d="M270 430c0-90 60-150 130-150s130 60 130 150z"/><path fill="#ffd27a" d="M330 430c0-60 30-95 70-95s70 35 70 95z"/><path fill="#d9b48a" d="M0 470h800v130H0z"/><ellipse cx="220" cy="480" rx="105" ry="56" fill="#c98546"/><ellipse cx="420" cy="500" rx="115" ry="60" fill="#d99a58"/><ellipse cx="620" cy="478" rx="100" ry="54" fill="#b8743a"/><path stroke="#7a4522" stroke-width="7" fill="none" d="M160 462l50 30M210 446l50 32M350 482l58 34M410 466l60 36M560 460l50 30"/>',
    ),
    text: [
      "The oven belongs to number 12, the flour to everybody. Each family brings its own dough, marked with a letter, and takes home what comes out under it.",
      "It began with a broken cooker. Now there is a list on the gate, and a rule that nobody bakes twice before everybody has baked once.",
    ],
  },
  {
    title: "A garden on the car park",
    lead: "Two hundred crates, and tomatoes by July.",
    alt: "Rows of green plants in wooden crates under a pale sky",
    picture: draw(
      '<path fill="#cfe0dc" d="M0 0h800v600H0z"/><path fill="#9aa9ad" d="M60 110h150v240H60zM240 160h120v190H240zM600 90h140v260H600z"/><path fill="#b9c4c6" d="M0 350h800v250H0z"/><path fill="#a56b43" d="M60 430h200v90H60zM300 430h200v90H300zM540 430h200v90H540z"/><path fill="#3f7a4f" d="M70 430c10-80 60-90 90-40 30-70 80-40 90 40zM310 430c0-60 50-110 80-50 40-60 90-20 100 50zM550 430c20-90 70-70 95-30 30-60 80-30 85 30z"/><circle cx="130" cy="400" r="13" fill="#d8483a"/><circle cx="205" cy="408" r="13" fill="#d8483a"/><circle cx="395" cy="396" r="13" fill="#d8483a"/><circle cx="640" cy="404" r="13" fill="#d8483a"/><path fill="#7f4f2f" d="M60 470h200v8H60zM300 470h200v8H300zM540 470h200v8H540z"/>',
    ),
    text: [
      "Nobody had parked on the upper deck since the cinema closed. The first crates came from a fruit seller, the soil from a building site next door.",
      "Water is the hard part. It comes up by a hose from the ground floor, on Tuesdays and Fridays, with somebody at each landing to call out the bends.",
    ],
  },
];

export default function ExpandingCardStories() {
  return (
    <ul className="grid w-full max-w-4xl grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-5">
      {stories.map(({ title, lead, alt, picture, text }) => (
        <li key={title} className="grid">
          <ExpandingCard>
            <ExpandingCardPreview className="pt-0">
              <ExpandingCardShared name="cover" className="aspect-4/3">
                <img src={picture} alt="" />
              </ExpandingCardShared>
              <CardContent className="flex flex-col gap-1.5 px-5">
                <CardTitle render={<h4 />}>
                  <ExpandingCardTrigger>{title}</ExpandingCardTrigger>
                </CardTitle>
                <CardDescription>{lead}</CardDescription>
              </CardContent>
            </ExpandingCardPreview>
            <ExpandingCardContent>
              <ExpandingCardClose />
              <ExpandingCardShared name="cover" className="aspect-video">
                <img src={picture} alt={alt} />
              </ExpandingCardShared>
              <div className="flex flex-col gap-4 p-6 sm:p-8">
                <ExpandingCardTitle>{title}</ExpandingCardTitle>
                <p className="text-muted-foreground">{lead}</p>
                {text.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </ExpandingCardContent>
          </ExpandingCard>
        </li>
      ))}
    </ul>
  );
}
