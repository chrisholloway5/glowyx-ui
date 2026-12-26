import { Card, CardContent, OutlineText } from "glowyx-ui";

const steps = [
  { title: "Send us a sketch", text: "A photo of a napkin will do. We ask about the rest." },
  { title: "Choose the wood", text: "Three samples come by post, and you keep them." },
  { title: "Collect your table", text: "Six weeks later it is ready, oiled and packed." },
];

export default function OutlineTextSteps() {
  return (
    <ol className="grid w-full gap-4 sm:grid-cols-3">
      {steps.map(({ title, text }, i) => (
        <li key={title}>
          <Card className="h-full">
            <CardContent>
              {/* The list counts already, so nobody has to hear the number twice. */}
              <p aria-hidden="true" className="font-extrabold text-7xl tabular-nums leading-none">
                <OutlineText
                  fill="view"
                  direction="up"
                  delay={i * 0.25}
                  surface="var(--card)"
                  color="var(--primary)"
                >
                  {i + 1}
                </OutlineText>
              </p>
              <h3 className="mt-6 font-semibold text-lg">{title}</h3>
              <p className="mt-1 text-muted-foreground">{text}</p>
            </CardContent>
          </Card>
        </li>
      ))}
    </ol>
  );
}
