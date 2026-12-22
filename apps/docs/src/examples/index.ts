import type { ComponentType } from "react";
import AuroraHero from "./aurora-hero";
import ButtonLoading from "./button-loading";
import ButtonSizes from "./button-sizes";
import ButtonVariants from "./button-variants";
import CardBasic from "./card-basic";
import DialogBasic from "./dialog-basic";
import GradientTextBasic from "./gradient-text-basic";
import GradientTextCustom from "./gradient-text-custom";
import InputBasic from "./input-basic";
import InputInvalid from "./input-invalid";

/** Every example, by file name. The docs page shows each one live, with its file as the code. */
export const examples: Record<string, ComponentType> = {
  "aurora-hero": AuroraHero,
  "button-loading": ButtonLoading,
  "button-sizes": ButtonSizes,
  "button-variants": ButtonVariants,
  "card-basic": CardBasic,
  "dialog-basic": DialogBasic,
  "gradient-text-basic": GradientTextBasic,
  "gradient-text-custom": GradientTextCustom,
  "input-basic": InputBasic,
  "input-invalid": InputInvalid,
};
