import { Dialog, DialogContent, DialogTitle, Tour, type TourProps, type TourStep } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

const steps: TourStep[] = [
  { id: "one", target: "#one", title: "The first", content: "It stands at the top." },
  { id: "two", target: "#two", title: "Far down", content: "Out of sight at first." },
  { id: "three", target: "#three", title: "In a box", content: "The box scrolls by itself." },
  { id: "four", target: "#four", title: "A large one", content: "Higher than the screen." },
  { id: "five", title: "In the centre", content: "Without a light." },
];

const Gap = ({ height }: { height: number }) => <div style={{ height }} />;
const line: CSSProperties = { display: "block", width: 120, height: 40, borderRadius: 10 };

function Page({ steps: some = steps, ...props }: Partial<TourProps>) {
  const [open, setOpen] = useState(false);
  const [pressed, setPressed] = useState<string[]>([]);
  const button = (name: string) => (
    <button
      type="button"
      id={name}
      style={line}
      onClick={() => setPressed((before) => [...before, name])}
    >
      {name}
    </button>
  );
  return (
    <>
      <style>{"html{scroll-padding-top:68px}"}</style>
      <header style={{ position: "sticky", top: 0, zIndex: 40, height: 60, background: "silver" }}>
        <button type="button" onClick={() => setOpen(true)}>
          Begin
        </button>
        <output>{pressed.join(" ")}</output>
      </header>
      <main style={{ padding: 20 }}>
        {button("one")}
        <Gap height={1500} />
        {button("two")}
        <Gap height={300} />
        <div data-box="" style={{ height: 200, width: 300, overflow: "auto" }}>
          <Gap height={700} />
          {button("three")}
          <Gap height={700} />
        </div>
        <Gap height={600} />
        <div id="four" style={{ height: 1400, background: "wheat" }} />
      </main>
      <Tour steps={some} open={open} onOpenChange={setOpen} {...props} />
    </>
  );
}

export const Plain = () => <Page />;
export const RightToLeft = () => (
  <div dir="rtl">
    <Page />
  </div>
);
export const WithoutVeil = () => <Page overlay="none" />;
export const ToUse = () => (
  <Page steps={[{ ...(steps[0] as TourStep), advanceOn: "click" }, ...steps.slice(4)]} />
);
export const AtOnce = () => (
  <>
    <main id="one" style={{ width: 200, height: 100 }} />
    <Tour steps={[{ ...(steps[0] as TourStep), side: "right" }]} defaultOpen rememberAs="spec" />
  </>
);

/** What it shows is in the dialog, and so is the tour. */
export const InADialog = () => (
  <Dialog defaultOpen>
    <DialogContent>
      <DialogTitle>New order</DialogTitle>
      <button type="button" id="one">
        Flour
      </button>
      <Tour steps={[{ ...(steps[0] as TourStep), interactive: true }]} defaultOpen />
    </DialogContent>
  </Dialog>
);

export function AfterADialog() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <p id="one">The first</p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Cookies</DialogTitle>
        </DialogContent>
      </Dialog>
      <Tour steps={steps.slice(0, 1)} defaultOpen />
    </>
  );
}
