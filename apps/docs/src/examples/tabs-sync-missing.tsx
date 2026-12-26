import { TabsContent, TabsList, TabsSync, TabsTrigger } from "glowyx-ui";

const steps = [
  {
    title: "Install the app",
    ways: {
      Windows: "Open the installer and follow it.",
      macOS: "Drag the app into the Applications folder.",
      Linux: "Make the file executable and start it.",
    },
  },
  {
    title: "Let it start with the computer",
    // Linux has no switch for it, so this set stays as it is when people pick Linux above.
    ways: {
      Windows: "Settings, Apps, Startup: switch it on.",
      macOS: "System Settings, General, Login Items: add it.",
    },
  },
];

export default function TabsSyncMissing() {
  return (
    <div className="grid w-full max-w-md gap-8">
      {steps.map(({ title, ways }) => (
        <section key={title}>
          <h3 className="mb-2 font-semibold">{title}</h3>
          <TabsSync syncKey="computer" values={Object.keys(ways)}>
            <TabsList variant="line" aria-label={`${title}: your computer`}>
              {Object.keys(ways).map((name) => (
                <TabsTrigger key={name} value={name}>
                  {name}
                </TabsTrigger>
              ))}
            </TabsList>
            {Object.entries(ways).map(([name, text]) => (
              <TabsContent key={name} value={name} className="text-sm">
                {text}
              </TabsContent>
            ))}
          </TabsSync>
        </section>
      ))}
    </div>
  );
}
