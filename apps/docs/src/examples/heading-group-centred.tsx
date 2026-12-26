import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Heading,
  HeadingEyebrow,
  HeadingGroup,
  HeadingLead,
} from "glowyx-ui";
import { SproutIcon } from "lucide-react";

const steps = [
  { title: "Visit", text: "Come by on a Saturday and look around." },
  { title: "Choose", text: "Pick a bed that is free this year." },
  { title: "Plant", text: "Begin in March, with seeds from the shed." },
];

export default function HeadingGroupCentred() {
  return (
    <div className="grid w-full max-w-3xl gap-8">
      <HeadingGroup align="center">
        <HeadingEyebrow variant="pill" icon={<SproutIcon />}>
          Beds are free for next spring
        </HeadingEyebrow>
        <Heading level={3}>From the gate to the first radish</Heading>
        <HeadingLead>Three steps, and nobody asks what you know about gardens.</HeadingLead>
      </HeadingGroup>
      <div className="grid gap-4 sm:grid-cols-3">
        {steps.map(({ title, text }) => (
          <Card key={title}>
            <CardHeader>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{text}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
