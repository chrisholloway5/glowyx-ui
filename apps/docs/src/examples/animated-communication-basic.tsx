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

const icons = [
  { name: "Alerts", Icon: AnimatedBellIcon },
  { name: "Mail", Icon: AnimatedMailIcon },
  { name: "Message", Icon: AnimatedMessageIcon },
  { name: "Typing", Icon: AnimatedMessageTypingIcon },
  { name: "Phone", Icon: AnimatedPhoneIcon },
  { name: "Incoming call", Icon: AnimatedPhoneIncomingIcon },
  { name: "Mention", Icon: AnimatedAtSignIcon },
  { name: "Announcement", Icon: AnimatedMegaphoneIcon },
  { name: "Inbox", Icon: AnimatedInboxIcon },
  { name: "Reply", Icon: AnimatedReplyIcon },
];

export default function AnimatedCommunicationBasic() {
  return (
    <ul className="grid w-full max-w-2xl grid-cols-2 gap-2 text-sm sm:grid-cols-4 md:grid-cols-5">
      {icons.map(({ name, Icon }) => (
        // The whole tile plays its icon.
        <li
          key={name}
          data-icon-trigger
          className="flex min-w-0 flex-col items-center gap-3 rounded-lg px-2 py-4 text-center hover:bg-muted"
        >
          <Icon size={32} />
          {name}
        </li>
      ))}
    </ul>
  );
}
