import { CardContent, CardDescription, CardHeader, CardTitle, TiltCard } from "glowyx-ui";

export default function TiltCardWholeCardAsALink() {
  return (
    <TiltCard
      render={<a href="#guide" />}
      className="w-full max-w-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <CardHeader>
        <CardTitle render={<h4 />}>Setting up your team</CardTitle>
        <CardDescription>A guide of six short steps.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">
        Invite people, share the first project and choose who can publish.
      </CardContent>
    </TiltCard>
  );
}
