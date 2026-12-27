import { SpoilerText } from "glowyx-ui";

const questions = [
  { ask: "Which sea has no coast?", answer: "The Sargasso Sea" },
  { ask: "What does a barometer measure?", answer: "The pressure of the air" },
  { ask: "How many knots is force 8?", answer: "34 to 40" },
];

export default function SpoilerTextAnswers() {
  return (
    <ol className="grid w-full max-w-md list-decimal gap-4 ps-6">
      {questions.map(({ ask, answer }, i) => (
        <li key={ask}>
          <p className="font-medium">{ask}</p>
          <p className="mt-1 text-muted-foreground">
            <SpoilerText variant="bar" label={`Show answer ${i + 1}`}>
              {answer}
            </SpoilerText>
          </p>
        </li>
      ))}
    </ol>
  );
}
