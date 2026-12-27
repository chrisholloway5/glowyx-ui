import {
  EmptyCartIllustration,
  EmptyInboxIllustration,
  EmptyListIllustration,
  NoDataIllustration,
  NoEventsIllustration,
  NoFavoritesIllustration,
  NoFilesIllustration,
  NoImagesIllustration,
  NoMembersIllustration,
  NoMessagesIllustration,
  NoNotificationsIllustration,
  NoOrdersIllustration,
  NoResultsIllustration,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type emptyIllustrations from "../content/items/empty-illustrations.ts";

const pictures = {
  EmptyList: EmptyListIllustration,
  NoResults: NoResultsIllustration,
  EmptyInbox: EmptyInboxIllustration,
  NoNotifications: NoNotificationsIllustration,
  NoMessages: NoMessagesIllustration,
  NoFiles: NoFilesIllustration,
  NoData: NoDataIllustration,
  EmptyCart: EmptyCartIllustration,
  NoFavorites: NoFavoritesIllustration,
  NoEvents: NoEventsIllustration,
  NoMembers: NoMembersIllustration,
  NoImages: NoImagesIllustration,
  NoOrders: NoOrdersIllustration,
};

export default function EmptyIllustrationsVariant({
  picture,
  ...props
}: CombinationOf<typeof emptyIllustrations>) {
  const Picture = pictures[picture];
  return <Picture {...props} />;
}
