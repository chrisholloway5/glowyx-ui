import {
  ChoiceCardDescription,
  ChoiceCardGroup,
  ChoiceCardMeta,
  ChoiceCardTitle,
  Field,
  FieldLabel,
  RadioCard,
  RadioGroup,
} from "glowyx-ui";

const plans = [
  { value: "solo", title: "Solo", text: "One person, three projects.", price: "€9 a month" },
  {
    value: "team",
    title: "Team",
    text: "Up to ten people, any number of projects.",
    price: "€29 a month",
  },
  {
    value: "company",
    title: "Company",
    text: "Single sign-on, and an audit log.",
    price: "€99 a month",
  },
];

export default function ChoiceCardPlans() {
  return (
    <Field name="plan" className="w-full max-w-3xl">
      <FieldLabel>Plan</FieldLabel>
      <RadioGroup defaultValue="team">
        <ChoiceCardGroup columns={3}>
          {plans.map((plan) => (
            <RadioCard key={plan.value} value={plan.value} layout="stack">
              <ChoiceCardTitle>{plan.title}</ChoiceCardTitle>
              <ChoiceCardDescription>{plan.text}</ChoiceCardDescription>
              <ChoiceCardMeta>{plan.price}</ChoiceCardMeta>
            </RadioCard>
          ))}
        </ChoiceCardGroup>
      </RadioGroup>
    </Field>
  );
}
