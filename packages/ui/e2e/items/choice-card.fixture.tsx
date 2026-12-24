import {
  ChoiceCardDescription,
  ChoiceCardGroup,
  ChoiceCardMedia,
  ChoiceCardMeta,
  ChoiceCardTitle,
  RadioCard,
  RadioGroup,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const plans = [
  { id: "solo", title: "Solo", text: "For one person." },
  {
    id: "team",
    title: "Team",
    text: "For everybody who works on the same projects, with roles, shared folders and a log of all that was changed.",
  },
  { id: "company", title: "Company", text: "Single sign-on." },
];

createRoot(document.getElementById("root") as HTMLElement).render(
  <RadioGroup aria-label="Plan">
    <ChoiceCardGroup columns={3}>
      {plans.map(({ id, title, text }) => (
        <RadioCard key={id} value={id} data-testid={id}>
          <ChoiceCardMedia variant="picture">
            <svg viewBox="0 0 160 90" aria-hidden="true" />
          </ChoiceCardMedia>
          <ChoiceCardTitle>{title}</ChoiceCardTitle>
          <ChoiceCardDescription>{text}</ChoiceCardDescription>
          <ChoiceCardMeta interactive>
            <a href={`#${id}`}>Details of {title}</a>
          </ChoiceCardMeta>
        </RadioCard>
      ))}
    </ChoiceCardGroup>
  </RadioGroup>,
);
