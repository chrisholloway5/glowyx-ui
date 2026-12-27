import { MotionScope, PauseMotionButton, WeightText } from "glowyx-ui";

export default function WeightTextHeadline() {
  return (
    <MotionScope>
      <div className="flex flex-col items-center gap-6 text-center">
        <h3 className="text-balance text-5xl leading-tight">
          <WeightText motion="wave" order="center">
            Made by hand, by the sea
          </WeightText>
        </h3>
        <PauseMotionButton />
      </div>
    </MotionScope>
  );
}
