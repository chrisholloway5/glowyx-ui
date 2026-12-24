import { Card, CardContent, CardHeader, CardTitle, ShowMore } from "glowyx-ui";

const steps = [
  ["Soak the beans", "Overnight, in three times as much cold water."],
  ["Brown the onions", "Slowly, until they are the colour of tea. It takes half an hour."],
  ["Add the roots", "Carrot, parsnip and celeriac, in pieces as large as a walnut."],
  ["Pour in the stock", "Just enough to cover everything, and bring it to the boil once."],
  ["Bake it", "Covered, at 150 degrees, for two and a half hours."],
  ["Take off the lid", "For the last twenty minutes, so that a crust can form."],
  ["Let it stand", "Ten minutes, with parsley and a little vinegar stirred in."],
];

export default function ShowMoreBlock() {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Bean stew</CardTitle>
      </CardHeader>
      <CardContent>
        <ShowMore
          height={240}
          align="center"
          moreLabel="Show all steps"
          lessLabel="Show fewer steps"
        >
          <ol className="space-y-4 text-sm">
            {steps.map(([title, text], index) => (
              <li key={title} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/12 font-medium text-primary text-xs">
                  {index + 1}
                </span>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </ShowMore>
      </CardContent>
    </Card>
  );
}
