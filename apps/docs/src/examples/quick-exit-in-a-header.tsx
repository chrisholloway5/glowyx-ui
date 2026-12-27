import { QuickExit } from "glowyx-ui";

export default function QuickExitInAHeader() {
  return (
    <header className="flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3 text-card-foreground">
      <span className="font-semibold">The Open Door</span>
      <QuickExit
        href="https://www.example.org/"
        label="Quick exit"
        position="static"
        variant="destructive"
      />
    </header>
  );
}
