import { PaymentFailed, type PaymentFailedProps } from "../blocks/payment-failed/payment-failed";
import {
  PaymentFailedBar,
  type PaymentFailedBarProps,
} from "../blocks/payment-failed/payment-failed-bar";
import { account } from "../blocks/payment-failed/payment-failed-data";

interface Props extends PaymentFailedProps {
  /** The bar on top. `null` leaves it out, as on the page that a mail leads to. */
  bar?: PaymentFailedBarProps | null;
}

/** The page inside the app, with the bar that stands on all of its pages. */
export default function InTheApp({ bar = {}, ...props }: Props) {
  return (
    <>
      {bar && <PaymentFailedBar {...bar} />}
      <PaymentFailed account={account} {...props} />
    </>
  );
}
