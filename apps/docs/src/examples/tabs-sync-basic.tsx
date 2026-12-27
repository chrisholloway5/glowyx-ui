import { TabsContent, TabsList, TabsSync, TabsTrigger } from "glowyx-ui";

const parts = [
  {
    name: "Dough",
    grams: ["500 g flour", "320 g water", "10 g salt"],
    cups: ["4 cups of flour", "1⅓ cups of water", "2 teaspoons of salt"],
  },
  {
    name: "Topping",
    grams: ["60 g olive oil", "8 g coarse salt"],
    cups: ["¼ cup of olive oil", "2 teaspoons of coarse salt"],
  },
];

export default function TabsSyncBasic() {
  return (
    <div className="grid w-full max-w-lg gap-8 sm:grid-cols-2">
      {parts.map(({ name, grams, cups }) => (
        <section key={name}>
          <h3 className="mb-2 font-semibold">{name}</h3>
          <TabsSync syncKey="measures" values={["grams", "cups"]}>
            <TabsList size="sm" aria-label={`Measures for the ${name.toLowerCase()}`}>
              <TabsTrigger value="grams">Grams</TabsTrigger>
              <TabsTrigger value="cups">Cups</TabsTrigger>
            </TabsList>
            {Object.entries({ grams, cups }).map(([measure, lines]) => (
              <TabsContent key={measure} value={measure}>
                <ul className="m-0 list-none space-y-1 p-0 text-sm">
                  {lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </TabsContent>
            ))}
          </TabsSync>
        </section>
      ))}
    </div>
  );
}
