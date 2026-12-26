import { Fragment, type ReactNode } from "react";
import {
  TextHighlight,
  type TextHighlightProps,
} from "../../src/components/effects/text-highlight.js";
import { FittedWords } from "./fitted.js";

const Page = ({ children }: { children: ReactNode }) => (
  <div style={{ width: 300, padding: 20, fontSize: 20, lineHeight: 1.6 }}>{children}</div>
);

const phrase =
  "the boat to the island leaves at half past nine from the old quay, and it doesn't wait for anybody";

export const Phrase = () => (
  <Page>
    Remember that <TextHighlight duration={10}>{phrase}</TextHighlight>.
  </Page>
);

const lines = (
  <>
    the boat to the island
    <br />
    leaves at half past nine
    <br />
    and doesn't wait for anybody
  </>
);

/**
 * Yours is the first paragraph, and the second has the same words without one. Their lines end where they
 * are told to: a line that is full to the last pixel can break sooner around a box with padding. And no
 * font draws "y," closer together here, which it can't across the edge of such a box.
 */
export const Place = () => (
  <Page>
    <div style={{ whiteSpace: "nowrap", fontKerning: "none" }}>
      <p>
        Remember that <TextHighlight>{lines}</TextHighlight>, <b>said the ferryman</b>.
      </p>
      <p>
        Remember that <span>{lines}</span>, <b>said the ferryman</b>.
      </p>
    </div>
  </Page>
);

export const Red = () => (
  <Page>
    <TextHighlight variant="block" color="red" duration={10} style={{ color: "transparent" }}>
      {phrase}
    </TextHighlight>
  </Page>
);

const tones = ["cobalt", "sun", "coral", "success", "neutral"] as const;
/** Not underline, which lies below the words and not behind them. */
const variants = ["marker", "block", "fade"] as const;

const Tones = (props: TextHighlightProps) => (
  <>
    {["background", "card", "muted"].map((surface) => (
      <div
        key={surface}
        style={{ background: `var(--${surface})`, padding: 12, color: "var(--muted-foreground)" }}
      >
        {variants.map((variant) => (
          <p key={variant} style={{ margin: 0, lineHeight: 1.6 }}>
            {tones.map((tone) => (
              <Fragment key={tone}>
                <TextHighlight variant={variant} tone={tone} {...props}>
                  {`word ${tone}`}
                </TextHighlight>{" "}
              </Fragment>
            ))}
          </p>
        ))}
      </div>
    ))}
  </>
);
export const Still = () => <Tones trigger="none" />;

export const Tight = () => (
  <h2 style={{ width: 420, padding: 20, fontSize: 40, lineHeight: 1.1 }}>
    {(["marker", "block"] as const).map((variant) => (
      <Fragment key={variant}>
        <TextHighlight variant={variant} trigger="none">
          Leaves quayside by eight, gently
        </TextHighlight>
        <br />
        <br />
      </Fragment>
    ))}
  </h2>
);

export const Links = () => (
  <Page>
    <a href="#quay">
      The way to <TextHighlight trigger="hover">the old quay</TextHighlight>
    </a>{" "}
    and <TextHighlight trigger="hover">nothing around it</TextHighlight>
  </Page>
);

export const LongBelow = () => (
  <Page>
    <div style={{ height: 2000 }} />
    <TextHighlight>{phrase}</TextHighlight>
  </Page>
);

export const Below = () => (
  <Page>
    <div style={{ height: 2000 }} />
    <TextHighlight>before noon</TextHighlight>
    <div style={{ height: 1000 }} />
  </Page>
);

const fitted = "leaves before noon";
export const Fitted = () => (
  <FittedWords
    ways={[
      ...variants.map((variant) => (
        <TextHighlight key={variant} variant={variant} trigger="none">
          {fitted}
        </TextHighlight>
      )),
      <TextHighlight key="without its room" className="mx-0 px-0" trigger="none">
        {fitted}
      </TextHighlight>,
    ]}
    plain={fitted}
  />
);
