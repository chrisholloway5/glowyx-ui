import { Card, CardContent, CardHeader, CardTitle, SkeletonFit } from "glowyx-ui";

export default function SkeletonLayoutsKnownTitle() {
  return (
    <SkeletonFit loading animation="shimmer" className="w-full max-w-xs">
      <Card>
        <CardHeader>
          <CardTitle data-skeleton="keep">Sales this week</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="font-semibold text-3xl">£12,480</p>
          <p className="text-muted-foreground text-sm">Up 8% on last week</p>
        </CardContent>
      </Card>
    </SkeletonFit>
  );
}
