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

const pictures = [
  [EmptyListIllustration, "Empty list"],
  [NoResultsIllustration, "No results"],
  [EmptyInboxIllustration, "Empty inbox"],
  [NoNotificationsIllustration, "No notifications"],
  [NoMessagesIllustration, "No messages"],
  [NoFilesIllustration, "No files"],
  [NoDataIllustration, "No data"],
  [EmptyCartIllustration, "Empty cart"],
  [NoFavoritesIllustration, "No favorites"],
  [NoEventsIllustration, "No events"],
  [NoMembersIllustration, "No members"],
  [NoImagesIllustration, "No images"],
  [NoOrdersIllustration, "No orders"],
] as const;

export default function EmptyIllustrationsBasic() {
  return (
    <div className="flex max-w-3xl flex-wrap justify-center gap-x-8 gap-y-6">
      {pictures.map(([Picture, name]) => (
        <figure key={name} className="flex w-40 max-w-full flex-col items-center gap-2">
          <Picture />
          <figcaption className="text-center text-muted-foreground text-sm">{name}</figcaption>
        </figure>
      ))}
    </div>
  );
}
