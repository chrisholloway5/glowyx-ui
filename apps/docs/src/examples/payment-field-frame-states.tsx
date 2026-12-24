import { PaymentFieldFrame } from "glowyx-ui";

/** Stands in for the frame that your payment provider puts here. */
const empty = <span className="block text-muted-foreground">1234 1234 1234 1234</span>;
const typed = <span className="block">4242 4242 4242 4242</span>;

export default function PaymentFieldFrameStates() {
  return (
    <div className="grid w-full max-w-2xl gap-x-6 gap-y-5 sm:grid-cols-2">
      <PaymentFieldFrame label="Empty">{empty}</PaymentFieldFrame>
      <PaymentFieldFrame label="With the focus" focused>
        {empty}
      </PaymentFieldFrame>
      <PaymentFieldFrame label="Complete" complete>
        {typed}
      </PaymentFieldFrame>
      <PaymentFieldFrame label="Loading" loading>
        {empty}
      </PaymentFieldFrame>
      <PaymentFieldFrame label="Wrong" error="This card number is too short.">
        <span className="block">4242 42</span>
      </PaymentFieldFrame>
      <PaymentFieldFrame label="Out of use" disabled>
        {typed}
      </PaymentFieldFrame>
    </div>
  );
}
