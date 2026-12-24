import {
  AccountReadyIllustration,
  AllDoneIllustration,
  CheckInboxIllustration,
  GoalReachedIllustration,
  MessageSentIllustration,
  OrderPlacedIllustration,
  PaymentDoneIllustration,
  PublishedIllustration,
  WelcomeIllustration,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type successIllustrations from "../content/items/success-illustrations.ts";

const pictures = {
  AllDone: AllDoneIllustration,
  MessageSent: MessageSentIllustration,
  PaymentDone: PaymentDoneIllustration,
  Welcome: WelcomeIllustration,
  AccountReady: AccountReadyIllustration,
  OrderPlaced: OrderPlacedIllustration,
  Published: PublishedIllustration,
  GoalReached: GoalReachedIllustration,
  CheckInbox: CheckInboxIllustration,
};

export default function SuccessIllustrationsVariant({
  picture,
  ...props
}: CombinationOf<typeof successIllustrations>) {
  const Picture = pictures[picture];
  return <Picture {...props} />;
}
