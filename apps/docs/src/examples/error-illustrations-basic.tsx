import {
  ExpiredIllustration,
  ForbiddenIllustration,
  MaintenanceIllustration,
  NotFoundIllustration,
  OfflineIllustration,
  PaymentFailedIllustration,
  ServerErrorIllustration,
  TimeoutIllustration,
  TooManyRequestsIllustration,
  UnsupportedIllustration,
} from "glowyx-ui";

const pictures = [
  [NotFoundIllustration, "Not found"],
  [ServerErrorIllustration, "Server error"],
  [OfflineIllustration, "Offline"],
  [ForbiddenIllustration, "Forbidden"],
  [MaintenanceIllustration, "Maintenance"],
  [ExpiredIllustration, "Expired"],
  [TimeoutIllustration, "Timeout"],
  [UnsupportedIllustration, "Unsupported"],
  [PaymentFailedIllustration, "Payment failed"],
  [TooManyRequestsIllustration, "Too many requests"],
] as const;

export default function ErrorIllustrationsBasic() {
  return (
    <div className="flex max-w-4xl flex-wrap justify-center gap-x-6 gap-y-6">
      {pictures.map(([Picture, name]) => (
        <figure key={name} className="flex w-40 max-w-full flex-col items-center gap-2">
          <Picture />
          <figcaption className="text-center text-muted-foreground text-sm">{name}</figcaption>
        </figure>
      ))}
    </div>
  );
}
