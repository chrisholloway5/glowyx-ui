import { Tabs, TabsContent, TabsList, TabsTrigger } from "glowyx-ui";

const cities =
  "Amsterdam, Barcelona, Bergen, Bologna, Bruges, Cork, Dresden, Ghent, Graz, Helsinki, Krakow, Lisbon, Lyon, Malmo, Porto, Riga, Seville, Tallinn, Turin, Vienna".split(
    ", ",
  );

export default function TabsArrows() {
  return (
    <Tabs defaultValue="Lisbon" className="w-full max-w-xl">
      <TabsList overflow="arrows" aria-label="Cities">
        {cities.map((city) => (
          <TabsTrigger key={city} value={city}>
            {city}
          </TabsTrigger>
        ))}
      </TabsList>
      {cities.map((city) => (
        <TabsContent key={city} value={city} className="text-sm">
          Trains, trams and places to stay in {city}.
        </TabsContent>
      ))}
    </Tabs>
  );
}
