import { AnimatedHandWaveIcon } from "glowyx-ui";

export default function AnimatedPeopleGreeting() {
  return (
    <div className="flex w-full max-w-sm items-start gap-4">
      {/* It waves once, as soon as it is on the screen. */}
      <AnimatedHandWaveIcon trigger="view" look="duotone" size={40} />
      <div className="min-w-0">
        <h3 className="font-semibold text-lg leading-snug">Good to see you, Mina</h3>
        <p className="mt-1 text-muted-foreground text-sm">
          Two people joined your team while you were away.
        </p>
      </div>
    </div>
  );
}
