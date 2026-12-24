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

const pictures = [
  [AllDoneIllustration, "All done"],
  [MessageSentIllustration, "Message sent"],
  [PaymentDoneIllustration, "Payment done"],
  [WelcomeIllustration, "Welcome"],
  [AccountReadyIllustration, "Account ready"],
  [OrderPlacedIllustration, "Order placed"],
  [PublishedIllustration, "Published"],
  [GoalReachedIllustration, "Goal reached"],
  [CheckInboxIllustration, "Check your inbox"],
] as const;

export default function SuccessIllustrationsBasic() {
  return (
    <div className="flex max-w-2xl flex-wrap justify-center gap-x-8 gap-y-6">
      {pictures.map(([Picture, name]) => (
        <figure key={name} className="flex w-40 max-w-full flex-col items-center gap-2">
          <Picture />
          <figcaption className="text-center text-muted-foreground text-sm">{name}</figcaption>
        </figure>
      ))}
    </div>
  );
}
