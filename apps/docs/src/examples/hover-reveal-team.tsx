import { HoverReveal, HoverRevealContent, HoverRevealMedia, Link } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: src="/team/ines.jpg". */
const portrait = (wall: string, skin: string, hair: string, shirt: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><path fill="${wall}" d="M0 0h600v600H0z"/><path fill="${hair}" d="M190 250c0-90 50-140 110-140s110 50 110 140v90H190z"/><path fill="${skin}" d="M262 330h76v90h-76z"/><ellipse cx="300" cy="260" rx="78" ry="98" fill="${skin}"/><path fill="${hair}" d="M218 240c10-70 50-95 90-95 45 0 70 35 76 90-50-5-80-20-100-45-15 25-35 42-66 50z"/><path fill="${shirt}" d="M110 600c0-130 70-190 152-196 20 30 56 30 76 0 82 6 152 66 152 196z"/></svg>`,
  )}`;

const people = [
  {
    name: "Inês Moreira",
    role: "Leads the workshop and teaches on Fridays.",
    picture: portrait("#d9cbb8", "#c98f6b", "#3a2a24", "#3f5d57"),
  },
  {
    name: "Tomasz Wolny",
    role: "Plans the routes and looks after the vans.",
    picture: portrait("#b9c7cf", "#e3b591", "#7a4a26", "#8f3f35"),
  },
  {
    name: "Adaeze Obi",
    role: "Answers every letter, mostly on the same day.",
    picture: portrait("#e2c3a6", "#7d4f38", "#1f1a1c", "#c79a3e"),
  },
];

export default function HoverRevealTeam() {
  return (
    <ul className="grid w-full max-w-3xl gap-4 sm:grid-cols-3">
      {people.map(({ name, role, picture }) => (
        <li key={name}>
          <HoverReveal cover="full" className="aspect-square">
            <HoverRevealMedia>
              <img src={picture} alt="" />
            </HoverRevealMedia>
            <HoverRevealContent aside={name}>
              <p className="mb-3 text-muted-foreground">{role}</p>
              <Link href="#write">Write to {name.split(" ")[0]}</Link>
            </HoverRevealContent>
          </HoverReveal>
        </li>
      ))}
    </ul>
  );
}
