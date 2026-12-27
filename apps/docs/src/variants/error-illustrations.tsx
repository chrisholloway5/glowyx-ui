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
import type { CombinationOf } from "../content/item.ts";
import type errorIllustrations from "../content/items/error-illustrations.ts";

const pictures = {
  NotFound: NotFoundIllustration,
  ServerError: ServerErrorIllustration,
  Offline: OfflineIllustration,
  Forbidden: ForbiddenIllustration,
  Maintenance: MaintenanceIllustration,
  Expired: ExpiredIllustration,
  Timeout: TimeoutIllustration,
  Unsupported: UnsupportedIllustration,
  PaymentFailed: PaymentFailedIllustration,
  TooManyRequests: TooManyRequestsIllustration,
};

export default function ErrorIllustrationsVariant({
  picture,
  ...props
}: CombinationOf<typeof errorIllustrations>) {
  const Picture = pictures[picture];
  return <Picture {...props} />;
}
