import { Alert, AlertActions, AlertDescription, AlertTitle, Button } from "glowyx-ui";

const looks = [
  ["card", "Card", "The calm one, and the default."],
  ["soft", "Soft", "Stands out on a page full of cards."],
  ["solid", "Solid", "For what can't wait."],
] as const;

export default function AlertActionsLooks() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      {looks.map(([appearance, title, text]) => (
        <Alert key={appearance} variant="error" appearance={appearance} role="none">
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription>{text}</AlertDescription>
          <AlertActions>
            <Button size="sm" variant="outline">
              Try again
            </Button>
          </AlertActions>
        </Alert>
      ))}
    </div>
  );
}
