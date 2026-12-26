import { Text } from "glowyx-ui";
import type { ReactNode } from "react";
import { Lamp } from "./lamp";

export interface PageHeadProps {
  title: ReactNode;
  text?: ReactNode;
  children?: ReactNode;
}

/** The top of a page: the lamp, and below it, in its light, what the page is about. */
export function PageHead({ title, text, children }: PageHeadProps) {
  return (
    <div className="lamplight flex flex-col items-center px-4 pb-12 text-center md:pb-16">
      <Lamp />
      <h1 className="mt-6 text-balance text-5xl leading-none md:text-7xl">{title}</h1>
      {text && (
        <Text className="mt-5 max-w-xl text-pretty text-base text-muted-foreground md:text-lg">
          {text}
        </Text>
      )}
      {children}
    </div>
  );
}
