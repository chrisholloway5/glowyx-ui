import { QuickExit } from "glowyx-ui";

export default function QuickExitBasic() {
  return (
    // Stands for the page, and keeps the button in its corner. In an app, leave this frame out.
    <div className="contain-layout w-full max-w-2xl rounded-xl border border-border px-6 pt-20 pb-8">
      <QuickExit href="https://www.example.org/" />
      <h3 className="font-semibold text-2xl">If you are afraid of somebody at home</h3>
      <p className="mt-3 max-w-prose text-muted-foreground leading-7">
        You can talk to us without giving your name. We listen first, and only do what you want us
        to do. If you are in danger now, call the emergency number.
      </p>
    </div>
  );
}
