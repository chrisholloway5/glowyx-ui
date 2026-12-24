import { Card, CardContent, CardDescription, CardHeader, CardTitle, PressRipple } from "glowyx-ui";

export default function PressRippleCardLink() {
  return (
    <Card
      render={<a href="#route" />}
      className="w-full max-w-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <CardHeader>
        <CardTitle render={<h4 />}>Round the reservoir</CardTitle>
        <CardDescription>9 km, about two and a half hours</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">
        Flat all the way, with a café at the dam. Good with children and in the rain.
      </CardContent>
      <PressRipple color="var(--primary)" intensity={0.14} />
    </Card>
  );
}
