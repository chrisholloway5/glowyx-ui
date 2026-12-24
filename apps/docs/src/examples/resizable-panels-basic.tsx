import { ResizableHandle, ResizablePanel, ResizablePanels } from "glowyx-ui";

const letters = [
  { from: "Harbour office", subject: "Your berth in June" },
  { from: "Nadia", subject: "Photos from the crossing" },
  { from: "Sail repair", subject: "Ready to collect" },
];

export default function ResizablePanelsBasic() {
  return (
    <ResizablePanels className="h-64 max-w-2xl overflow-hidden rounded-lg border border-border text-sm">
      <ResizablePanel id="letters" defaultSize="40%" minSize={96}>
        <ul className="p-1.5">
          {letters.map(({ from, subject }) => (
            <li key={subject} className="wrap-break-word rounded-md p-2 first:bg-muted">
              <p className="font-medium">{from}</p>
              <p className="text-muted-foreground">{subject}</p>
            </li>
          ))}
        </ul>
      </ResizablePanel>
      <ResizableHandle label="Resize the list of letters" />
      <ResizablePanel id="letter" minSize={96}>
        <article className="wrap-break-word p-4 leading-6">
          <h3 className="font-medium">Your berth in June</h3>
          <p className="mt-2 text-muted-foreground">
            We have kept number 14 for you from the third to the tenth. Water and power are on the
            quay.
          </p>
        </article>
      </ResizablePanel>
    </ResizablePanels>
  );
}
