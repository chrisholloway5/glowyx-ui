import {
  Button,
  Card,
  CardContent,
  Result,
  ResultActions,
  ResultDescription,
  ResultDetails,
  ResultIcon,
  ResultTitle,
} from "glowyx-ui";

export default function ResultError() {
  return (
    <Card className="w-full max-w-md">
      <CardContent>
        <Result status="error" size="md">
          <ResultIcon />
          <ResultTitle>Your card was declined</ResultTitle>
          <ResultDescription>
            Nothing was charged. Check the number, or pay with another card.
          </ResultDescription>
          <ResultDetails>
            Request <code>req_7Q2mN8vXc41LpWz0RtY6sB3kHd9JfGa5</code>
          </ResultDetails>
          <ResultActions>
            <Button>Try again</Button>
            <Button variant="outline">Use another card</Button>
          </ResultActions>
        </Result>
      </CardContent>
    </Card>
  );
}
