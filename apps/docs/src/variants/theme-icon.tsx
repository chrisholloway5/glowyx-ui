import { ThemeIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type themeIcon from "../content/items/theme-icon.ts";

export default function ThemeIconVariant(props: CombinationOf<typeof themeIcon>) {
  return <ThemeIcon {...props} />;
}
