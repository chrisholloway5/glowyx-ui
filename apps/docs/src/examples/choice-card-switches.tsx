import {
  ChoiceCardDescription,
  ChoiceCardGroup,
  ChoiceCardMedia,
  ChoiceCardTitle,
  SwitchCard,
} from "glowyx-ui";
import { CalendarIcon, MessageSquareIcon, TimerIcon } from "lucide-react";

const features = [
  {
    name: "comments",
    title: "Comments",
    text: "People can write below each page.",
    Icon: MessageSquareIcon,
  },
  {
    name: "calendar",
    title: "Calendar",
    text: "Shows every due date in one place.",
    Icon: CalendarIcon,
  },
  { name: "time", title: "Time tracking", text: "Adds a timer to each task.", Icon: TimerIcon },
];

export default function ChoiceCardSwitches() {
  return (
    <ChoiceCardGroup className="w-full max-w-md">
      {features.map(({ name, title, text, Icon }) => (
        <SwitchCard key={name} name={name} defaultChecked={name === "comments"}>
          <ChoiceCardMedia>
            <Icon aria-hidden="true" />
          </ChoiceCardMedia>
          <ChoiceCardTitle>{title}</ChoiceCardTitle>
          <ChoiceCardDescription>{text}</ChoiceCardDescription>
        </SwitchCard>
      ))}
    </ChoiceCardGroup>
  );
}
