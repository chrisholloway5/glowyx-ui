import { Timeline } from "glowyx-ui";

export default function TimelineAlternate() {
  return (
    <Timeline
      align="alternate"
      marker="ring"
      label="The bakery through the years"
      className="max-w-3xl"
      items={[
        {
          id: "2009",
          title: "One oven",
          time: "2009",
          dateTime: "2009",
          description: "Bread for the street, six days a week, from a shop of 20 square metres.",
        },
        {
          id: "2014",
          title: "A second shop",
          time: "2014",
          dateTime: "2014",
          description: "By the station, with coffee and the first cakes.",
        },
        {
          id: "2020",
          title: "Our own mill",
          time: "2020",
          dateTime: "2020",
          description: "Since then the flour comes from twelve farms nearby.",
        },
        {
          id: "2026",
          title: "A school for bakers",
          time: "2026",
          dateTime: "2026",
          description: "Eight apprentices a year learn the trade with us.",
        },
      ]}
    />
  );
}
