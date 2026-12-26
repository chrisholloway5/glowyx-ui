import {
  Button,
  Card,
  CardContent,
  PaymentFailedIllustration,
  Result,
  ResultActions,
  ResultDescription,
  ResultIcon,
  ResultTitle,
} from "glowyx-ui";

export default function ErrorIllustrationsPaymentFailed() {
  return (
    <Card className="w-full max-w-md">
      <CardContent>
        <Result status="error" size="md">
          <ResultIcon>
            <PaymentFailedIllustration />
          </ResultIcon>
          <ResultTitle>Your bank didn't accept the payment</ResultTitle>
          <ResultDescription>
            Nothing was charged, and your seats are kept for ten more minutes.
          </ResultDescription>
          <ResultActions>
            <Button>Try another card</Button>
            <Button variant="outline">Pay by bank transfer</Button>
          </ResultActions>
        </Result>
      </CardContent>
    </Card>
  );
}
