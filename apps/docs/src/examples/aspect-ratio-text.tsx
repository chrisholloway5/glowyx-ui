import { AspectRatio } from "glowyx-ui";

export default function AspectRatioText() {
  return (
    <AspectRatio ratio="wide" fit="none" className="max-w-xl rounded-xl">
      <blockquote className="flex flex-col justify-center gap-3 p-6">
        <p className="font-medium text-lg">
          We measured the room twice and still had to carry the table back down the stairs.
        </p>
        <footer className="text-muted-foreground text-sm">From the visitors' book</footer>
      </blockquote>
    </AspectRatio>
  );
}
