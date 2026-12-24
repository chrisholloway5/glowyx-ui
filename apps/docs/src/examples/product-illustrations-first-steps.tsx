import {
  Button,
  Card,
  IntegrationsIllustration,
  NotificationsIllustration,
  SecurityIllustration,
} from "glowyx-ui";

const steps = [
  {
    Picture: SecurityIllustration,
    title: "Protect your account",
    text: "Add a second step to your sign-in. It takes a minute.",
    action: "Set it up",
  },
  {
    Picture: IntegrationsIllustration,
    title: "Connect your calendar",
    text: "Meetings and deadlines then stand side by side.",
    action: "Connect",
  },
  {
    Picture: NotificationsIllustration,
    title: "Choose your notifications",
    text: "Only what needs you today, or everything as it happens.",
    action: "Choose",
  },
];

export default function ProductIllustrationsFirstSteps() {
  return (
    <ol className="flex w-full max-w-xl flex-col gap-3">
      {steps.map(({ Picture, title, text, action }) => (
        <li key={title}>
          <Card className="flex flex-row flex-wrap items-center gap-x-5 gap-y-3 p-4">
            <Picture size="sm" className="shrink-0" />
            <div className="min-w-0 flex-1 basis-48">
              <h3 className="font-semibold">{title}</h3>
              <p className="text-muted-foreground text-sm">{text}</p>
            </div>
            <Button variant="outline" size="sm" aria-label={`${action}: ${title}`}>
              {action}
            </Button>
          </Card>
        </li>
      ))}
    </ol>
  );
}
