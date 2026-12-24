import {
  Button,
  OrderPlacedIllustration,
  Result,
  ResultActions,
  ResultDescription,
  ResultDetails,
  ResultIcon,
  ResultTitle,
} from "glowyx-ui";

export default function SuccessIllustrationsOrderPlaced() {
  return (
    <Result>
      <ResultIcon>
        <OrderPlacedIllustration size="lg" animated />
      </ResultIcon>
      <ResultTitle render={<h2 />}>Thank you, Ada</ResultTitle>
      <ResultDescription>
        We are packing your order now and will email you as soon as it is on its way.
      </ResultDescription>
      <ResultDetails>
        <dl>
          <div>
            <dt>Order</dt>
            <dd>
              <code>HB-2048-772</code>
            </dd>
          </div>
          <div>
            <dt>Arrives</dt>
            <dd>Friday or Saturday</dd>
          </div>
        </dl>
      </ResultDetails>
      <ResultActions>
        <Button nativeButton={false} render={<a href="#order" />}>
          See your order
        </Button>
        <Button variant="outline">Keep shopping</Button>
      </ResultActions>
    </Result>
  );
}
