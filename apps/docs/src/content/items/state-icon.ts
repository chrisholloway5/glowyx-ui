import type { Item } from "../item.ts";

const stateIcon = {
  kind: "lib",
  id: "state-icon",
  title: "State Icon",
  description: "The shared root and classes of icons that turn from one state into another.",
  exports: ["stateIconProps", "iconSizes", "iconWeights", "StateIconOwnProps"],
} as const satisfies Item;

export default stateIcon;
