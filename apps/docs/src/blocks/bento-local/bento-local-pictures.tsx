import { SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";

/** The large picture, and the small one. Any element that says what is on it. */
export const pictures: readonly ReactNode[] = [
  <SamplePicture key="room" scene="table" label="A wooden table by the window, laid for two" />,
  <SamplePicture
    key="street"
    scene="street"
    label="Mill Lane with its lamp and the old lime tree"
  />,
];
