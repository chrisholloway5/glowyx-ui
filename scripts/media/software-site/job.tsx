import { cn } from "cn";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Heading,
  Input,
  SamplePicture,
  type SampleScene,
} from "glowyx-ui";
import { ArrowRightIcon, SendIcon } from "lucide-react";
import { AppWindow, Face, type Person } from "./parts.tsx";

const facts = [
  ["Wanted by", "Tuesday, noon"],
  ["For", "Main hall"],
  ["Costs", "$120 of $150"],
] as const;

const steps = [
  ["Count what we have", true],
  ["Ask the school next door", true],
  ["Book the van", false],
] as const;

const photos: readonly SampleScene[] = ["classroom", "facade"];

const talk: readonly { who: Person; at: string; text: string }[] = [
  { who: "Ada", at: "9:12 AM", text: "The school has forty. They need them back by Sunday." },
  { who: "Kwabena", at: "9:20 AM", text: "I take it from here. Is the van free on Tuesday?" },
  { who: "Hemi", at: "9:31 AM", text: "From eleven. I drive." },
];

/** Whose it was, and whose it is now. */
const Handover = () => (
  <Card className="flex-row items-center gap-3 rounded-xl border-primary/40 bg-primary/6 p-3 text-sm">
    <span className="flex items-center gap-1.5">
      <Face of="Ada" size="md" />
      <ArrowRightIcon className="size-4 text-primary" />
      <Face of="Kwabena" size="md" />
    </span>
    <span className="min-w-0">
      <span className="block font-medium">Kwabena has it now</span>
      <span className="block text-muted-foreground text-xs">{"With notes, photos and costs"}</span>
    </span>
  </Card>
);

const Photos = ({ className }: { className: string }) => (
  <div className="grid grid-cols-2 gap-2.5">
    {photos.map((scene) => (
      <SamplePicture
        key={scene}
        scene={scene}
        label=""
        className={cn("aspect-auto w-full rounded-lg", className)}
      />
    ))}
  </div>
);

const Said = ({ who, at, text }: (typeof talk)[number]) => (
  <li className="flex gap-2.5 text-sm">
    <Face of={who} />
    <div className="min-w-0">
      <p className="text-xs leading-6">
        <span className="font-semibold">{who}</span>{" "}
        <span className="text-muted-foreground">{at}</span>
      </p>
      <p className="leading-5">{text}</p>
    </div>
  </li>
);

export function Job({ narrow }: { narrow: boolean }) {
  const [, taken] = talk;
  if (narrow) {
    return (
      <AppWindow
        page="Board"
        title="Ask for 40 more chairs"
        about="Main hall, by Tuesday noon"
        narrow
        className="flex flex-col gap-3"
      >
        <Handover />
        <Photos className="h-14" />
        {taken && (
          <ul>
            <Said {...taken} />
          </ul>
        )}
      </AppWindow>
    );
  }
  return (
    <AppWindow
      page="Board"
      title="Ask for 40 more chairs"
      about="Open house, in hand since Monday"
      aside={
        <Button size="sm" variant="outline">
          Hand it over
        </Button>
      }
      narrow={false}
      className="grid grid-cols-[minmax(0,1fr)_15.5rem] gap-6"
    >
      <div className="flex min-w-0 flex-col gap-4">
        <Handover />
        <dl className="grid grid-cols-3 gap-3 text-sm">
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt className="text-muted-foreground text-xs">{name}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <Photos className="h-26" />
        <div>
          <Heading level={2} size="title-sm" className="text-sm">
            Steps
          </Heading>
          <ul className="mt-1">
            {steps.map(([step, done]) => (
              <li
                key={step}
                className="flex h-10 items-center gap-3 border-border border-b text-sm"
              >
                <Checkbox defaultChecked={done} aria-label={step} />
                <span className={cn(done && "text-muted-foreground line-through")}>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <aside className="flex min-h-0 flex-col border-border border-s ps-5 pb-5">
        <Heading level={2} size="title-sm" className="flex items-center gap-2 text-sm">
          Talk
          <Badge variant="secondary">3 are told</Badge>
        </Heading>
        <ul className="mt-3 flex flex-col gap-4">
          {talk.map((line) => (
            <Said key={line.at} {...line} />
          ))}
        </ul>
        <div className="mt-auto flex gap-2">
          <Input size="sm" aria-label="Say something" placeholder="Say something" />
          <Button size="sm" aria-label="Send">
            <SendIcon />
          </Button>
        </div>
      </aside>
    </AppWindow>
  );
}
