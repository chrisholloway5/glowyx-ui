import {
  type MediaAsset,
  type MediaFolder,
  MediaPickerBrowser,
  type MediaUploadTask,
  SamplePicture,
  type SampleScene,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type mediaPicker from "../content/items/media-picker.ts";

const scenes: SampleScene[] = ["harbour", "hills", "street", "table", "room", "workshop"];
const assets: MediaAsset[] = scenes.map((scene, index) => ({
  id: scene,
  name: `${scene}.jpg`,
  src: `/photos/${scene}.jpg`,
  width: 1200,
  height: 800,
  bytes: 248_000 + index * 41_000,
  folder: index % 2 ? "outside" : "inside",
}));
const folders: MediaFolder[] = [
  { id: "inside", name: "Inside", count: 3 },
  { id: "outside", name: "Outside", count: 3 },
];
const picture = ({ id }: MediaAsset) => (
  <SamplePicture scene={id as SampleScene} label="" className="size-full" />
);
/** Never comes to an end, so that the picture of it stands still. */
const upload = ({ onProgress }: MediaUploadTask) => {
  onProgress(60);
  return new Promise<MediaAsset>(() => {});
};

export default function MediaPickerVariant({
  layout,
  size,
  choice,
  state,
}: CombinationOf<typeof mediaPicker>) {
  const several = choice === "several";
  const isEmpty = state === "empty" || state === "loading" || state === "error";
  return (
    <MediaPickerBrowser
      layout={layout}
      size={size}
      multiple={several}
      max={state === "full" ? 2 : undefined}
      defaultValue={
        state === "nothing-found" || isEmpty
          ? undefined
          : several
            ? ["harbour", "table"]
            : "harbour"
      }
      assets={isEmpty ? [] : assets}
      folders={folders}
      loading={state === "loading"}
      error={state === "error" ? "The server is being looked after until noon." : undefined}
      onRetry={() => {}}
      query={state === "nothing-found" ? "castle" : ""}
      onUpload={upload}
      renderPicture={picture}
      locale="en-US"
      className="w-160 max-w-full"
    />
  );
}
