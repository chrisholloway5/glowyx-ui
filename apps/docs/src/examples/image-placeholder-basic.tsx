import { ImagePlaceholder } from "glowyx-ui";

export default function ImagePlaceholderBasic() {
  return (
    <div className="w-full max-w-sm">
      <ImagePlaceholder kind="product" ratio="video" label="No picture of this lamp yet" />
      <p className="mt-3 font-medium text-sm">Reading lamp, brass</p>
      <p className="text-muted-foreground text-sm">Back in stock in March</p>
    </div>
  );
}
