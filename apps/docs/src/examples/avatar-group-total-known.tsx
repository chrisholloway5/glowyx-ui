import { AvatarGroup, Card, CardContent, CardDescription, CardHeader, CardTitle } from "glowyx-ui";

/** The server sends the first three, and how many there are. */
const going = {
  total: 128,
  first: [{ name: "Ana López" }, { name: "Ben Okafor" }, { name: "Chloé Martin" }],
};

export default function AvatarGroupTotalKnown() {
  return (
    <Card className="w-full max-w-xs">
      <CardHeader>
        <CardTitle render={<h4 />}>Run along the harbour</CardTitle>
        <CardDescription>Sunday, 9 in the morning</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-3 text-sm">
        <AvatarGroup label="Going" people={going.first} total={going.total} overlap="large" />
        <span aria-hidden="true" className="text-muted-foreground">
          {going.total} going
        </span>
      </CardContent>
    </Card>
  );
}
