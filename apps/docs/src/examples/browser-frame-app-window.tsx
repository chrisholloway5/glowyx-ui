import { BrowserFrame, BrowserFrameScreen } from "glowyx-ui";

const lines = [
  { who: "Narrator", text: "The tide had gone out twice since anybody last saw the boat." },
  { who: "Marta", text: "It was tied up when I left. I tied it myself." },
  { who: "Per", text: "Then somebody untied it who knows your knots." },
];

export default function BrowserFrameAppWindow() {
  return (
    <BrowserFrame
      bar="title"
      title="The Quay, act one"
      controls="symbols"
      label="A writing program with the script of a play"
      className="max-w-lg"
    >
      <BrowserFrameScreen>
        <div className="flex flex-col gap-4 p-6 leading-relaxed sm:p-8">
          {lines.map(({ who, text }) => (
            <p key={who}>
              <span className="block font-semibold text-muted-foreground text-xs">{who}</span>
              {text}
            </p>
          ))}
        </div>
      </BrowserFrameScreen>
    </BrowserFrame>
  );
}
