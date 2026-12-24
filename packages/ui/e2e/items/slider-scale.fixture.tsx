import {
  DirectionProvider,
  Slider,
  SliderBubble,
  SliderInput,
  SliderLabel,
  SliderMarks,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

const stops = [10, 100, 1_000, 10_000, 100_000];

function Scene({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div data-testid={id} style={{ padding: "8px 16px" }}>
      {children}
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <Scene id="ends">
      <Slider defaultValue={3} max={6} aria-label="Agreement">
        <SliderMarks
          values="steps"
          labels={[
            "Strongly disagree",
            "Disagree",
            "Rather not",
            "Undecided",
            "Rather",
            "Agree",
            "Strongly agree",
          ]}
        />
      </Slider>
    </Scene>
    <Scene id="uneven">
      <Slider
        defaultValue={10}
        min={10}
        max={100_000}
        step={10}
        scale={stops}
        aria-label="Price"
        locale="en-US"
      >
        <SliderMarks values={stops} />
        <SliderBubble />
      </Slider>
    </Scene>
    <Scene id="range">
      <Slider defaultValue={[20, 80]} thumbLabels={["From", "To"]}>
        <SliderBubble show="always" />
      </Slider>
    </Scene>
    <Scene id="wide">
      <Slider
        defaultValue={100}
        aria-label="Wide"
        style={{ marginInline: -16, width: "calc(100% + 32px)" }}
      >
        <SliderBubble show="always" format={() => "a hundred per cent of it"} />
      </Slider>
    </Scene>
    <Scene id="snap">
      <Slider defaultValue={128} max={1024} aria-label="Storage">
        <SliderMarks values={[0, 128, 256, 512, 1024]} snap />
      </Slider>
    </Scene>
    <Scene id="rtl">
      <DirectionProvider direction="rtl">
        <div dir="rtl">
          <Slider
            defaultValue={10}
            min={10}
            max={100_000}
            step={10}
            scale={stops}
            aria-label="From the right"
          >
            <SliderMarks
              values={stops}
              labels={["ten", "", "a thousand", "", "a hundred thousand"]}
            />
          </Slider>
        </div>
      </DirectionProvider>
    </Scene>
    <Scene id="upright">
      <Slider
        orientation="vertical"
        defaultValue={10}
        min={10}
        max={100_000}
        step={10}
        scale={stops}
        aria-label="Upright"
      >
        <SliderMarks values={stops} labels />
        <SliderBubble show="always" />
      </Slider>
    </Scene>
    <Scene id="typed">
      <Slider defaultValue={200} max={500} step={10}>
        <SliderLabel>Budget</SliderLabel>
        <SliderInput />
      </Slider>
    </Scene>
  </>,
);
