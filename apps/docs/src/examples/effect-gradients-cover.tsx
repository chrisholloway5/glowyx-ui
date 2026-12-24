import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "glowyx-ui";

export default function EffectGradientsCover() {
  return (
    <div className="grid w-full max-w-2xl gap-6 sm:grid-cols-2">
      <Card className="gradient-deep-sea text-white">
        <CardHeader className="pt-24">
          <CardTitle>Below the thermocline</CardTitle>
          <CardDescription className="text-white">
            Six dives, told by those who made them.
          </CardDescription>
        </CardHeader>
      </Card>
      <Card className="gradient-late-sun">
        <CardContent className="mt-auto px-3 pt-16">
          <div className="rounded-lg bg-card p-4 text-card-foreground">
            <CardTitle>The last field</CardTitle>
            <CardDescription className="mt-1.5">
              No text reads on all of this one, so the words have a panel.
            </CardDescription>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
