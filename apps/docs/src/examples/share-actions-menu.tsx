import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ShareActions,
} from "glowyx-ui";

export default function ShareActionsMenu() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Rowing for beginners</CardTitle>
        <CardDescription>Saturdays at nine, from the Kelpworth slipway</CardDescription>
        <CardAction>
          <ShareActions
            layout="menu"
            labels={{ group: "Share this course" }}
            url="https://kelpworth.example/courses/rowing"
            title="Rowing for beginners"
            text="Shall we do this one together?"
          />
        </CardAction>
      </CardHeader>
      <CardContent className="text-sm">
        Four mornings, two in each boat. We lend you the oars and the life jackets.
      </CardContent>
    </Card>
  );
}
