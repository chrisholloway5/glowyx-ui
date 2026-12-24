import {
  Button,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SpotlightCard,
} from "glowyx-ui";

export default function SpotlightCardOneColour() {
  return (
    <SpotlightCard colors={["var(--glow-1)"]} intensity={0.1} className="w-full max-w-sm">
      <CardHeader>
        <CardTitle render={<h4 />}>Backups</CardTitle>
        <CardDescription>The last one ran at 09:00 and took two minutes.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" size="sm">
          Back up now
        </Button>
      </CardContent>
    </SpotlightCard>
  );
}
