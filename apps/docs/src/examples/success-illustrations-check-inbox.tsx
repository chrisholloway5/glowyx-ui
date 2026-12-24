import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  CheckInboxIllustration,
} from "glowyx-ui";

export default function SuccessIllustrationsCheckInbox() {
  return (
    <Card className="w-full max-w-sm text-center">
      <CardContent className="flex justify-center">
        <CheckInboxIllustration />
      </CardContent>
      <CardHeader>
        <CardTitle render={<h3 />}>Check your inbox</CardTitle>
        <CardDescription>
          We sent a link to ada@example.com. Open it within an hour to finish signing up.
        </CardDescription>
      </CardHeader>
      <CardFooter className="flex-wrap justify-center gap-2">
        <Button variant="outline">Send it again</Button>
        <Button variant="ghost">Use another address</Button>
      </CardFooter>
    </Card>
  );
}
