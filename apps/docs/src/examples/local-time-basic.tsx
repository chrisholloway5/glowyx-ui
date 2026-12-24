import { Card, CardContent, CardDescription, CardHeader, CardTitle, LocalTime } from "glowyx-ui";

export default function LocalTimeBasic() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Baking with rye</CardTitle>
        <CardDescription>A free webinar with time for questions</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">
        Starts <LocalTime value="2027-01-14T17:00:00Z" className="font-medium" />
      </CardContent>
    </Card>
  );
}
