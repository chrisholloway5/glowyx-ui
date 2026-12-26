import { Text } from "glowyx-ui";
import type { ReactNode, Ref } from "react";
import { Lamp } from "./lamp";

export interface PageHeadProps {
  title: ReactNode;
  text?: ReactNode;
  /** For a page that shows something else after a press: the focus goes to its new title. */
  titleRef?: Ref<HTMLHeadingElement>;
  /** For a title that changes while people wait, such as "One moment": a screen reader says the new one. */
  live?: boolean;
  children?: ReactNode;
}

/** For a page whose title stands in a section of its own: the lamp alone, with its light. */
export function LampAbove() {
  return (
    <div className="lamplight -mt-20 flex justify-center pt-16 print:hidden">
      <Lamp />
    </div>
  );
}

/** The top of a page: the lamp, and below it, in its light, what the page is about. */
export function PageHead({ title, text, titleRef, live, children }: PageHeadProps) {
  return (
    <div className="lamplight -mt-20 flex flex-col items-center px-4 pt-16 pb-10 text-center md:pb-14">
      <Lamp className="print:hidden" />
      <h1
        ref={titleRef}
        tabIndex={titleRef ? -1 : undefined}
        aria-live={live ? "polite" : undefined}
        className="mt-6 max-w-4xl text-balance text-5xl leading-none outline-none md:text-7xl"
      >
        {title}
      </h1>
      {text && (
        <Text className="mt-5 max-w-xl text-balance text-base text-muted-foreground md:text-lg">
          {text}
        </Text>
      )}
      {children}
    </div>
  );
}
