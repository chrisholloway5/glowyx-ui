import { ScrollRow, ScrollRowItem, ScrollRowViewport } from "glowyx-ui";

const places = [
  {
    name: "Cabin under the pines",
    where: "By the lake, sleeps four",
    tone: "from-chart-1/30 to-chart-1/60",
  },
  {
    name: "Lighthouse keeper's flat",
    where: "On the cliff, sleeps two",
    tone: "from-chart-2/30 to-chart-2/60",
  },
  {
    name: "The old school",
    where: "In the village, sleeps ten",
    tone: "from-chart-3/30 to-chart-3/60",
  },
  {
    name: "Boat with a stove",
    where: "On the canal, sleeps three",
    tone: "from-chart-4/30 to-chart-4/60",
  },
  {
    name: "Room over the bakery",
    where: "By the market, sleeps two",
    tone: "from-chart-5/30 to-chart-5/60",
  },
  {
    name: "Shepherd's hut",
    where: "On the hill, sleeps two",
    tone: "from-chart-1/20 to-chart-2/60",
  },
  {
    name: "House with a tiled roof",
    where: "By the station, sleeps six",
    tone: "from-chart-2/20 to-chart-3/60",
  },
];

export default function ScrollRowBasic() {
  return (
    <ScrollRow
      label="Places to stay"
      perView={{ base: 1.2, sm: 2.2, lg: 3 }}
      snap="start"
      className="w-full max-w-3xl"
    >
      <ScrollRowViewport>
        {places.map(({ name, where, tone }) => (
          <ScrollRowItem key={name}>
            <a
              href="#place"
              className="block rounded-lg focus-visible:outline-3 focus-visible:outline-ring focus-visible:outline-offset-2"
            >
              {/* Stands for a photo. */}
              <span className={`block aspect-4/3 rounded-lg bg-linear-to-br ${tone}`} />
              <span className="mt-2 block font-medium">{name}</span>
              <span className="block text-muted-foreground text-sm">{where}</span>
            </a>
          </ScrollRowItem>
        ))}
      </ScrollRowViewport>
    </ScrollRow>
  );
}
