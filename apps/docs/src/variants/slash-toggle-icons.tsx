import {
  BellToggleIcon,
  CameraToggleIcon,
  CaptionsToggleIcon,
  EyeToggleIcon,
  LocationToggleIcon,
  MicToggleIcon,
  ScreenShareToggleIcon,
  SpeakerToggleIcon,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type slashToggleIcons from "../content/items/slash-toggle-icons.ts";

const icons = {
  eye: EyeToggleIcon,
  mic: MicToggleIcon,
  camera: CameraToggleIcon,
  bell: BellToggleIcon,
  speaker: SpeakerToggleIcon,
  "screen-share": ScreenShareToggleIcon,
  location: LocationToggleIcon,
  captions: CaptionsToggleIcon,
};

export default function SlashToggleIconsVariant({
  icon,
  state,
  ...props
}: CombinationOf<typeof slashToggleIcons>) {
  const Icon = icons[icon];
  return <Icon {...props} on={state === "on"} />;
}
