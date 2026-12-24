import { CallGrid, type CallPerson } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type callGrid from "../content/items/call-grid.ts";

const figure = (wall: string, shirt: string, skin: string) => (
  <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path fill={wall} d="M0 0h320v180H0z" />
    <path fill={shirt} d="M88 180c2-40 28-56 72-56s70 16 72 56z" />
    <ellipse cx="160" cy="80" rx="30" ry="37" fill={skin} />
  </svg>
);

const plan = (
  <svg viewBox="0 0 640 360" aria-hidden="true">
    <path fill="#f7f5ef" d="M0 0h640v360H0z" />
    <path fill="none" stroke="#33415c" strokeWidth="4" d="M90 70h460l-50 200H140zM320 70v200" />
  </svg>
);

const mira: CallPerson = {
  id: "mira",
  name: "Mira Halvorsen",
  stream: figure("#3d5a6c", "#e0a458", "#d9a07b"),
};

const six: CallPerson[] = [
  mira,
  { id: "tomas", name: "Tomás Rivera", stream: figure("#5b4b6e", "#4f9d8b", "#b97a56") },
  { id: "yuki", name: "Yuki Tanabe", stream: figure("#4a6350", "#d46a6a", "#edc3a2") },
  { id: "amara", name: "Amara Diallo" },
  { id: "jonas", name: "Jonas Weber", stream: figure("#6b5344", "#5f7fbf", "#f0c9a8") },
  { id: "leila", name: "Leila Haddad" },
];

const states: Record<
  Exclude<CombinationOf<typeof callGrid>["state"], "default">,
  Partial<CallPerson>
> = {
  speaking: { speaking: true },
  muted: { muted: true },
  "camera-off": { cameraOff: true },
  screen: { screen: plan },
  poor: { connection: "poor" },
  lost: { connection: "lost" },
};

export default function CallGridVariant({ layout, state }: CombinationOf<typeof callGrid>) {
  return (
    <CallGrid
      layout={layout}
      people={state === "default" ? six : [{ ...mira, ...states[state] }]}
      label={`${layout}, ${state}`}
      className="w-96 max-w-full"
    />
  );
}
