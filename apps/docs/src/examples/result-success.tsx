import {
  Button,
  Result,
  ResultActions,
  ResultDescription,
  ResultDetails,
  ResultIcon,
  ResultTitle,
} from "glowyx-ui";

export default function ResultSuccess() {
  return (
    <Result>
      <ResultIcon />
      <ResultTitle render={<h2 />}>Thank you for your order</ResultTitle>
      <ResultDescription>
        We've sent the receipt to ada@example.com. Your parcel leaves tomorrow.
      </ResultDescription>
      <ResultDetails>
        <dl>
          <div>
            <dt>Order</dt>
            <dd>
              <code>HB-2048-771</code>
            </dd>
          </div>
          <div>
            <dt>Paid</dt>
            <dd>€86.40</dd>
          </div>
        </dl>
      </ResultDetails>
      <ResultActions>
        <Button nativeButton={false} render={<a href="#order" />}>
          Follow your order
        </Button>
        <Button variant="outline">Print receipt</Button>
      </ResultActions>
    </Result>
  );
}
