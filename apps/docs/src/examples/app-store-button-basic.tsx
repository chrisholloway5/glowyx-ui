import { AppStoreButton, AppStoreButtons } from "glowyx-ui";

export default function AppStoreButtonBasic() {
  return (
    <AppStoreButtons>
      <AppStoreButton href="#iphone" title="iPhone" />
      <AppStoreButton href="#android" title="Android" />
    </AppStoreButtons>
  );
}
