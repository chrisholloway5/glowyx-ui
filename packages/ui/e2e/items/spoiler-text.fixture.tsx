import { SpoilerText, type SpoilerTextProps } from "glowyx-ui";
import type { CSSProperties } from "react";

const type: CSSProperties = { font: "18px/1.6 Georgia, serif", margin: 16, maxWidth: 420 };
const link: CSSProperties = { color: "inherit" };
const plain: CSSProperties = { font: "inherit", color: "inherit" };

const Story = (props: SpoilerTextProps) => (
  <>
    <button type="button">Before</button>
    <p style={type} id="story">
      In the last scene{" "}
      <SpoilerText {...props}>
        the daughter of the keeper climbs the{" "}
        <a href="#tower" tabIndex={0} style={link}>
          old tower
        </a>{" "}
        and puts out the lamp
      </SpoilerText>
      . See it in a dark room.
    </p>
    <button type="button" style={plain}>
      After
    </button>
  </>
);

export const Dust = () => <Story />;
export const Blur = () => <Story variant="blur" />;
export const Bar = () => <Story variant="bar" />;
export const Open = () => <Story defaultOpen />;
export const Again = () => <Story hideAgain />;
/** The words alone, in a red that nothing else has. */
export const Red = () => (
  <>
    {(["dust", "blur", "bar"] as const).map((variant) => (
      <p key={variant} style={{ ...type, color: "rgb(220, 0, 0)" }}>
        <SpoilerText variant={variant} id={variant}>
          {variant === "blur" ? "4182" : <span style={{ background: "rgb(0, 0, 220)" }}>4182</span>}
        </SpoilerText>
      </p>
    ))}
  </>
);
