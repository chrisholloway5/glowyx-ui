import { Toaster, type ToasterProps, toast, toastProgress } from "glowyx-ui";

function show() {
  toast.success("Your report is ready", {
    description: "Sales in November, 14 pages",
    timeout: 60_000,
    action: { label: "Open", onClick() {} },
    secondaryAction: { label: "Later", onClick() {} },
  });
  toastProgress("Uploading holiday.mp4", { description: "4.2 of 12.4 MB", progress: 34 });
  toast.error("Two rows are missing", { timeout: 60_000, showTimer: true });
}

function Scene(props: ToasterProps) {
  return (
    <main>
      <button type="button" onClick={show}>
        Show three
      </button>
      <button type="button" onClick={() => toast("One more", { timeout: 60_000 })}>
        Show one more
      </button>
      <Toaster {...props} />
    </main>
  );
}

export const Pile = () => <Scene stack="pile" />;
export const PileAtTheTop = () => <Scene stack="pile" position="top-right" appearance="solid" />;
export const List = () => <Scene />;
