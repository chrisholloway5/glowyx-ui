import { ScrollArea, Separator } from "glowyx-ui";

const changes = [
  { version: "1.12.0", date: "9 Dec", note: "Tables sort by any column." },
  { version: "1.11.2", date: "28 Nov", note: "Fixed the focus ring on small tabs." },
  { version: "1.11.1", date: "21 Nov", note: "Toasts wrap long web addresses." },
  { version: "1.11.0", date: "14 Nov", note: "Added the collapsible panel." },
  { version: "1.10.3", date: "30 Oct", note: "Dialogs fit narrow phones." },
  { version: "1.10.2", date: "22 Oct", note: "Sliders respect right-to-left pages." },
  { version: "1.10.1", date: "17 Oct", note: "Smoother menu close." },
  { version: "1.10.0", date: "3 Oct", note: "Added the number field." },
  { version: "1.9.4", date: "19 Sep", note: "Switches read better in dark mode." },
  { version: "1.9.3", date: "12 Sep", note: "Fixed the combobox's empty state." },
];

export default function ScrollAreaBasic() {
  return (
    <ScrollArea className="h-64 w-full max-w-sm rounded-xl border border-border">
      <div className="flex flex-col gap-3 p-4">
        <p className="font-medium text-sm">Recent changes</p>
        {changes.map((change) => (
          <div key={change.version} className="flex flex-col gap-3">
            <Separator />
            <div className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium font-mono text-sm">{change.version}</span>
                <span className="text-muted-foreground text-xs tabular-nums">{change.date}</span>
              </div>
              <span className="text-muted-foreground text-sm">{change.note}</span>
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
