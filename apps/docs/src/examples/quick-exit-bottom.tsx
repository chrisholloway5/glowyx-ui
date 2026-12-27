import { QuickExit } from "glowyx-ui";

export default function QuickExitBottom() {
  return (
    // Stands for the screen of a phone. In an app, leave this frame out.
    <div className="contain-layout h-110 w-full max-w-xs rounded-2xl border border-border p-5">
      <QuickExit href="https://www.example.org/" label="Leave now" position="bottom" size="lg" />
      <h3 className="font-semibold text-xl">Letters you are afraid to open</h3>
      <p className="mt-3 text-muted-foreground leading-7">
        Put them all in one bag and bring them along. We open them together, sort them by date, and
        write down what has to be paid first. Nobody here will be cross with you.
      </p>
    </div>
  );
}
