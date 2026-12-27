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

const pictures = Object.entries({
  EmptyListIllustration,
  NoResultsIllustration,
  EmptyInboxIllustration,
  NoNotificationsIllustration,
  NoMessagesIllustration,
  NoFilesIllustration,
  NoDataIllustration,
  EmptyCartIllustration,
  NoFavoritesIllustration,
  NoEventsIllustration,
  NoMembersIllustration,
  NoImagesIllustration,
  NoOrdersIllustration,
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

/** The folder has a dashed line on the page and on the tint of the accent. */
export function Tones() {
  return (["primary", "neutral", "warm"] as const).map((tone) => (
    <NoFilesIllustration key={tone} tone={tone} />
  ));
}
