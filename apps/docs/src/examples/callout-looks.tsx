import { Callout, CalloutContent, CalloutTitle } from "glowyx-ui";

const looks = [
  ["soft", "Soft", "A tint of the tone: the one to start with."],
  ["outline", "Outline", "A clear line around it, for a page that has tinted boxes already."],
  ["solid", "Solid", "Filled with the tone, for the one thing nobody may miss."],
  ["plain", "Plain", "Only a rule at its start, for long texts."],
] as const;

export default function CalloutLooks() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      {looks.map(([variant, title, text]) => (
        <Callout key={variant} variant={variant} tone="brand">
          <CalloutTitle>{title}</CalloutTitle>
          <CalloutContent>{text}</CalloutContent>
        </Callout>
      ))}
    </div>
  );
}
