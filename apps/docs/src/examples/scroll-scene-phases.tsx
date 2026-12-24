import { Link, ScrollBox, ScrollScene, ScrollSceneStage } from "glowyx-ui";

const steps = [
  { title: "Bring what is broken.", text: "A lamp, a toaster, a coat with a torn sleeve." },
  { title: "Sit down with somebody who knows.", text: "You do the work, and they show you how." },
  {
    title: "Take it home again.",
    text: "Eight of ten things leave repaired.",
    link: { href: "#dates", label: "See the next dates" },
  },
];

/** Written out, because Tailwind reads this file and doesn't run it. */
const emphasis = [
  "group-data-[phase=1]:text-foreground group-not-data-flat:group-data-[phase=1]:before:bg-primary",
  "group-data-[phase=2]:text-foreground group-not-data-flat:group-data-[phase=2]:before:bg-primary",
  "group-data-[phase=3]:text-foreground group-not-data-flat:group-data-[phase=3]:before:bg-primary",
];

export default function ScrollScenePhases() {
  return (
    <ScrollBox
      axis="y"
      label="How the repair café works"
      className="h-96 w-full max-w-lg rounded-lg border border-border bg-card text-card-foreground [--glowyx-sticky-top:0px]"
    >
      <p className="px-6 py-10 text-muted-foreground">Scroll down in this box.</p>
      <ScrollScene phases={steps.length} aria-label="Three steps">
        {/* All three can be read all the time. The phase only says which one stands out. */}
        <ScrollSceneStage className="group px-6 py-4">
          <ol className="grid gap-6 border-border border-s-2">
            {steps.map(({ title, text, link }, i) => (
              <li
                key={title}
                data-phase-at={i / steps.length}
                className={`relative ps-6 text-muted-foreground transition-colors motion-reduce:transition-none before:absolute before:inset-y-0 before:-start-0.5 before:w-0.5 before:transition-colors group-data-flat:text-foreground ${emphasis[i]}`}
              >
                <p className="font-semibold text-xl tracking-tight">{title}</p>
                <p>{text}</p>
                {link && <Link href={link.href}>{link.label}</Link>}
              </li>
            ))}
          </ol>
        </ScrollSceneStage>
      </ScrollScene>
      <p className="px-6 py-16 text-muted-foreground">Every first Saturday, from ten to two.</p>
    </ScrollBox>
  );
}
