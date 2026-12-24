import { AppStoreButton } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type appStoreButton from "../content/items/app-store-button.ts";

const titles = {
  phone: "Android",
  tablet: "tablets",
  desktop: "Windows",
  web: "the web",
  terminal: "Linux",
};

export default function AppStoreButtonVariant({
  state,
  ...props
}: CombinationOf<typeof appStoreButton>) {
  return (
    <AppStoreButton
      {...props}
      title={titles[props.platform]}
      href={state === "default" ? "#app" : undefined}
    />
  );
}
