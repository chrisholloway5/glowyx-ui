import {
  AnimatedAtSignIcon,
  AnimatedBellIcon,
  AnimatedInboxIcon,
  AnimatedMailIcon,
  AnimatedMegaphoneIcon,
  AnimatedMessageIcon,
  AnimatedMessageTypingIcon,
  AnimatedPhoneIcon,
  AnimatedPhoneIncomingIcon,
  AnimatedReplyIcon,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type animatedCommunication from "../content/items/animated-communication.ts";

const icons = {
  bell: AnimatedBellIcon,
  mail: AnimatedMailIcon,
  message: AnimatedMessageIcon,
  "message-typing": AnimatedMessageTypingIcon,
  phone: AnimatedPhoneIcon,
  "phone-incoming": AnimatedPhoneIncomingIcon,
  "at-sign": AnimatedAtSignIcon,
  megaphone: AnimatedMegaphoneIcon,
  inbox: AnimatedInboxIcon,
  reply: AnimatedReplyIcon,
};

export default function AnimatedCommunicationVariant({
  icon,
  ...props
}: CombinationOf<typeof animatedCommunication>) {
  const Icon = icons[icon];
  return <Icon {...props} />;
}
