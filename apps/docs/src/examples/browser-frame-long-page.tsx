import { BrowserFrame, BrowserFrameScreen, IconButton } from "glowyx-ui";
import { ExternalLinkIcon } from "lucide-react";

const walks = [
  { name: "Round the lake", text: "Flat, on gravel, with benches. Two hours with a dog." },
  { name: "Up to the old quarry", text: "Steep at first. The view from the top is worth it." },
  { name: "Along the stream", text: "Shady in summer. Wear boots after rain." },
  { name: "To the mill and back", text: "The mill sells bread on Saturdays until noon." },
  { name: "The long ridge", text: "A whole day. Take water, there is none on the way." },
];

export default function BrowserFrameLongPage() {
  return (
    <BrowserFrame
      address="https://walks.example/around-the-village"
      finish="dark"
      label="A page with five walks around a village"
      actions={
        <IconButton
          label="Open the page"
          size="sm"
          nativeButton={false}
          render={<a href="#walks" />}
        >
          <ExternalLinkIcon />
        </IconButton>
      }
      className="max-w-xl"
    >
      <BrowserFrameScreen scroll maxHeight="20rem">
        <div className="flex flex-col gap-6 p-6 sm:p-8">
          <p className="font-semibold text-2xl">Five walks around the village</p>
          {walks.map(({ name, text }) => (
            <div key={name} className="rounded-lg bg-muted p-5">
              <p className="font-medium">{name}</p>
              <p className="text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </BrowserFrameScreen>
    </BrowserFrame>
  );
}
