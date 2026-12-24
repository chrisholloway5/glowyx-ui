import { CardDescription, CardHeader, CardTitle, SpotlightCard } from "glowyx-ui";

const features = [
  { title: "Fast", text: "Pages arrive ready to read, and nothing jumps while they load." },
  { title: "Accessible", text: "Every part works with a keyboard and has a name." },
  { title: "Yours", text: "Copy the source into your project and change what you like." },
];

export default function SpotlightCardFeatureRow() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-3">
      {features.map(({ title, text }) => (
        <SpotlightCard key={title}>
          <CardHeader>
            <CardTitle render={<h4 />}>{title}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
        </SpotlightCard>
      ))}
    </div>
  );
}
