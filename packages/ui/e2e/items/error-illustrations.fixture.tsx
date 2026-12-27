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

const pictures = Object.entries({
  NotFoundIllustration,
  ServerErrorIllustration,
  OfflineIllustration,
  ForbiddenIllustration,
  MaintenanceIllustration,
  ExpiredIllustration,
  TimeoutIllustration,
  UnsupportedIllustration,
  PaymentFailedIllustration,
  TooManyRequestsIllustration,
});

export function Pictures() {
  return pictures.map(([name, Picture]) => (
    <div key={name}>
      <Picture data-as-drawn={name} size="lg" animated />
      <div style={{ width: 96 }}>
        <Picture data-narrow="" size="lg" />
      </div>
    </div>
  ));
}

/** In each size, for a page whose styles haven't come. */
export function Sizes() {
  return (["sm", "md", "lg"] as const).map((size) => (
    <MaintenanceIllustration key={size} size={size} />
  ));
}
