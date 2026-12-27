import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  GeneratedLabel,
  GeneratedLabelContent,
  GeneratedSurface,
} from "glowyx-ui";

export default function GeneratedLabelBasic() {
  return (
    <GeneratedSurface render={<Card className="w-full max-w-md" />}>
      <CardHeader>
        <CardTitle>What guests say</CardTitle>
        <CardAction>
          <GeneratedLabel>
            <GeneratedLabelContent align="end">
              <p>
                Our assistant wrote this from 214 reviews of the last six months. It can be wrong,
                so read a few of them too.
              </p>
            </GeneratedLabelContent>
          </GeneratedLabel>
        </CardAction>
      </CardHeader>
      <CardContent className="text-sm leading-relaxed">
        Most of them praise the breakfast and the quiet rooms at the back. Several found the stairs
        steep, and there is no lift. Those who came by car paid for a garage nearby.
      </CardContent>
    </GeneratedSurface>
  );
}
