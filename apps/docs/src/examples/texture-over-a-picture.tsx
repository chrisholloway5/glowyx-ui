import { SamplePicture, Texture } from "glowyx-ui";

export default function TextureOverAPicture() {
  return (
    <figure className="w-full max-w-lg">
      <div className="relative isolate overflow-hidden rounded-lg">
        <SamplePicture scene="hills" className="block aspect-video w-full" />
        <Texture over strength="strong" className="opacity-16" />
      </div>
      <figcaption className="mt-3 text-muted-foreground text-sm">
        The ridge above Harlow, first light
      </figcaption>
    </figure>
  );
}
