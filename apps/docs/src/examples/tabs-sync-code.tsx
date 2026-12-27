import { CodeBlock, TabsContent, TabsList, TabsSync, TabsTrigger } from "glowyx-ui";

const languages = [
  { value: "python", name: "Python" },
  { value: "javascript", name: "JavaScript" },
  { value: "shell", name: "Shell" },
];

const sections: { title: string; text: string; code: Record<string, string> }[] = [
  {
    title: "Read a sensor",
    text: "Each sensor has an address of its own.",
    code: {
      python: 'reading = station.read("harbour")\nprint(reading.wind)',
      javascript: 'const reading = await station.read("harbour");\nconsole.log(reading.wind);',
      shell: "station read harbour --only wind",
    },
  },
  {
    title: "Wait for a storm",
    text: "It calls you back once the wind is stronger than the limit.",
    code: {
      python: "@station.on_wind(above=20)\ndef warn(reading):\n    siren.start()",
      javascript: "station.onWind({ above: 20 }, () => siren.start());",
      shell: 'station watch harbour --wind-above 20 --then "siren start"',
    },
  },
];

export default function TabsSyncCode() {
  return (
    <div className="grid w-full max-w-xl gap-8">
      {sections.map(({ title, text, code }) => (
        <section key={title} className="min-w-0">
          <h3 className="mb-1 font-semibold">{title}</h3>
          <p className="mb-3 text-muted-foreground text-sm">{text}</p>
          <TabsSync syncKey="language" values={languages.map(({ value }) => value)}>
            <TabsList variant="ghost" size="sm" aria-label={`Language: ${title}`}>
              {languages.map(({ value, name }) => (
                <TabsTrigger key={value} value={value}>
                  {name}
                </TabsTrigger>
              ))}
            </TabsList>
            {languages.map(({ value, name }) => (
              <TabsContent key={value} value={value}>
                <CodeBlock code={code[value] ?? ""} language={value} label={`${title}, ${name}`} />
              </TabsContent>
            ))}
          </TabsSync>
        </section>
      ))}
    </div>
  );
}
