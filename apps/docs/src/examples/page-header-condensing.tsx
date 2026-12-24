import {
  Badge,
  PageHeader,
  PageHeaderAction,
  PageHeaderActions,
  PageHeaderMeta,
  PageHeaderTitle,
} from "glowyx-ui";

const steps = [
  "Soak the beans overnight in plenty of cold water.",
  "Drain them, cover them with fresh water and bring it to the boil.",
  "Skim off the foam, then let them simmer for an hour.",
  "Cut the onion, the carrot and the celery into small cubes.",
  "Soften them in olive oil over a low heat for ten minutes.",
  "Add the garlic, the thyme and the tomatoes.",
  "Pour in the beans with enough of their water to cover all of it.",
  "Let it cook for another half hour and stir now and then.",
  "Mash a ladle of the beans to thicken the soup.",
  "Season with salt, pepper and a little vinegar.",
];

export default function PageHeaderCondensing() {
  return (
    // A page works the same. Here a box scrolls, so that the header has something to leave.
    <section
      aria-label="Recipe"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard.
      tabIndex={0}
      className="h-96 w-full overflow-y-auto rounded-md border border-border px-5 pb-5 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <PageHeader condense className="pt-5">
        <PageHeaderTitle headingLevel={3}>White bean soup</PageHeaderTitle>
        <PageHeaderMeta>
          <Badge variant="secondary">Vegan</Badge>
          <span>Two hours, serves four</span>
        </PageHeaderMeta>
        <PageHeaderActions>
          <PageHeaderAction>Print</PageHeaderAction>
          <PageHeaderAction main>Save recipe</PageHeaderAction>
        </PageHeaderActions>
      </PageHeader>
      <ol className="mt-6 list-decimal space-y-4 ps-5 text-sm leading-relaxed">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}
