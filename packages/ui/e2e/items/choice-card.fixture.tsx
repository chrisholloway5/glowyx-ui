import {
  CheckboxCard,
  ChoiceCardDescription,
  ChoiceCardGroup,
  ChoiceCardMedia,
  ChoiceCardMeta,
  ChoiceCardTitle,
  NumberField,
  RadioCard,
  RadioGroup,
  Switch,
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

const long = "A title that goes on for so long that it needs a second line and then a third";

const cards = (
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
  </RadioGroup>
);

/** Controls of their own in a card, which are no state of the card. */
const inside = (
  <ChoiceCardGroup>
    <CheckboxCard data-testid="plain">
      <ChoiceCardTitle>Plain</ChoiceCardTitle>
    </CheckboxCard>
    <CheckboxCard data-testid="stepper">
      <ChoiceCardTitle>Seats</ChoiceCardTitle>
      <ChoiceCardMeta interactive>
        <NumberField aria-label="How many" min={0} defaultValue={0} />
      </ChoiceCardMeta>
    </CheckboxCard>
    <CheckboxCard data-testid="switch">
      <ChoiceCardTitle>Backups</ChoiceCardTitle>
      <ChoiceCardMeta interactive>
        <Switch aria-label="Each hour" defaultChecked />
      </ChoiceCardMeta>
    </CheckboxCard>
  </ChoiceCardGroup>
);

const corners = (
  <ChoiceCardGroup columns={3}>
    {(["sm", "md", "lg"] as const).map((size) => (
      <CheckboxCard key={size} size={size} layout="stack" indicator="corner">
        <ChoiceCardTitle>{long}</ChoiceCardTitle>
      </CheckboxCard>
    ))}
    <CheckboxCard>
      <ChoiceCardTitle data-testid="short">Short</ChoiceCardTitle>
    </CheckboxCard>
    <CheckboxCard>
      <ChoiceCardTitle data-testid="tall">Tall</ChoiceCardTitle>
      <ChoiceCardDescription>{long}</ChoiceCardDescription>
    </CheckboxCard>
  </ChoiceCardGroup>
);

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <div id="cards">{cards}</div>
    <div id="inside">{inside}</div>
    <div id="corners">{corners}</div>
    <div id="beside" style={{ display: "flex", gap: 16 }}>
      <RadioGroup aria-label="Size" style={{ display: "contents" }}>
        <ChoiceCardGroup>
          <RadioCard value="s">
            <ChoiceCardTitle>Small</ChoiceCardTitle>
          </RadioCard>
          <RadioCard value="l">
            <ChoiceCardTitle>Large</ChoiceCardTitle>
          </RadioCard>
        </ChoiceCardGroup>
      </RadioGroup>
      <div style={{ width: 20, height: 600 }} />
    </div>
  </>,
);
