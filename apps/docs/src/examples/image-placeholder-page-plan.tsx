import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ImagePlaceholder,
} from "glowyx-ui";

const walks = [
  { title: "Along the canal", detail: "6 km, flat, two hours", kind: "image" },
  { title: "Up to the old mill", detail: "9 km, steep in places", kind: "map" },
  { title: "Birds of the marsh", detail: "4 km, with a guide", kind: "audio" },
] as const;

export default function ImagePlaceholderPagePlan() {
  return (
    <ul className="grid w-full max-w-3xl gap-4 sm:grid-cols-3">
      {walks.map(({ title, detail, kind }) => (
        <li key={title}>
          <Card className="h-full gap-4 overflow-hidden pt-0">
            <ImagePlaceholder kind={kind} tone="brand" ratio={4 / 3} className="rounded-none" />
            <CardHeader>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{detail}</CardDescription>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm">Every Saturday</CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
