import { DeviceFrame, DeviceFrameScreen, ImagePlaceholder } from "glowyx-ui";

export default function DeviceFrameOutline() {
  return (
    <DeviceFrame
      device="tablet"
      orientation="landscape"
      finish="outline"
      label="Plan of an article on a tablet: the picture at the start, the text beside it"
    >
      <DeviceFrameScreen screenWidth={1180}>
        <div className="flex h-full gap-12 p-14">
          <ImagePlaceholder size="lg" className="w-1/2 rounded-3xl" />
          <div className="flex flex-1 flex-col gap-7 pt-6">
            <p className="font-semibold text-5xl">Title, two lines at most</p>
            <p className="text-2xl text-muted-foreground">Author and date</p>
            {["w-full", "w-11/12", "w-full", "w-10/12", "w-7/12"].map((width, line) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the lines never change their order.
              <div key={line} className={`h-5 rounded-full bg-muted ${width}`} />
            ))}
          </div>
        </div>
      </DeviceFrameScreen>
    </DeviceFrame>
  );
}
