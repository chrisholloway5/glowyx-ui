"use client";

import {
  Button,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  Slider,
  SliderLabel,
  SliderValue,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { chipClass, swatchClass, swatchRingClass, swatchToggleClass } from "../chosen";
import { ColorField } from "../color-field";
import {
  type Art,
  cssColor,
  type IconStyle,
  iconStyles,
  inside,
  type Look,
  SIZES,
  themeColors,
} from "./art";

const titleOf = (style: string) => style.charAt(0).toUpperCase() + style.slice(1);
/** What duotone's pale part has where nothing else is said, in per cent. */
const TONE = 25;

/** The five styles, each shown by the same drawing. */
export function StyleSwitch({
  value,
  onValueChange,
  arts,
  label = "Style",
  className,
}: {
  value: IconStyle;
  onValueChange: (style: IconStyle) => void;
  /** One icon in every style. Without it the names stand alone. */
  arts: Readonly<Record<IconStyle, Art>> | undefined;
  label?: string;
  className?: string;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={([style]) => {
        // Pressed again, a style stays: there is always one.
        if (style) onValueChange(style as IconStyle);
      }}
      className={`grid w-full grid-cols-[repeat(auto-fit,minmax(3.15rem,1fr))] gap-1 ${className ?? ""}`}
    >
      {iconStyles.map((style) => (
        <Toggle
          key={style}
          value={style}
          className={`${chipClass} h-14 min-w-0 flex-col gap-1 rounded-md px-0 text-[0.6875rem] sm:text-xs`}
        >
          {arts ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="size-6"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: paths of our own drawings
              dangerouslySetInnerHTML={{ __html: inside(arts[style]) }}
            />
          ) : null}
          {titleOf(style)}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

export function SizeSlider({
  value,
  onValueChange,
  className,
}: {
  value: number;
  onValueChange: (size: number) => void;
  className?: string;
}) {
  return (
    <Slider
      min={SIZES[0]}
      max={SIZES[1]}
      step={2}
      value={value}
      onValueChange={(size) => onValueChange(size as number)}
      className={`gap-0 ${className ?? ""}`}
    >
      <SliderLabel>Size</SliderLabel>
      <SliderValue>{(_, [size]) => `${size} px`}</SliderValue>
    </Slider>
  );
}

/** The colour of all icons, and how strong duotone's pale part is. */
export function ColorSettings({
  look: { color, tone },
  duotone,
  onChange,
}: {
  look: Look;
  duotone: boolean;
  onChange: (change: { color?: string; tone?: number }) => void;
}) {
  const own = color !== "" && !(color in themeColors);
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="outline" className="justify-start px-3">
            <span
              data-swatch=""
              className={`${swatchClass} size-4 rounded-full`}
              style={{ backgroundColor: color ? cssColor(color) : "var(--foreground)" }}
            />
            Colour
          </Button>
        }
      />
      <PopoverContent align="end" className="flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-5">
        <PopoverTitle className="sr-only">Colour of the icons</PopoverTitle>
        <ToggleGroup
          aria-label="Colours of the theme"
          value={own ? [] : [color || "text"]}
          onValueChange={([next]) => {
            if (next) onChange({ color: next === "text" ? "" : next });
          }}
          className="grid grid-cols-[repeat(auto-fit,minmax(3.25rem,1fr))] gap-2"
        >
          {Object.entries(themeColors).map(([name, title]) => (
            <Toggle
              key={title}
              value={name || "text"}
              className={`${swatchToggleClass} h-auto min-w-0 flex-col gap-2 py-1 text-xs`}
            >
              <span
                className={`${swatchClass} ${swatchRingClass} size-8 rounded-full`}
                style={{ backgroundColor: name ? `var(--${name})` : "var(--foreground)" }}
              />
              <span className="whitespace-normal text-center leading-4">{title}</span>
            </Toggle>
          ))}
        </ToggleGroup>
        <ColorField
          label="Any colour"
          format="hex"
          value={own ? color : ""}
          onValueChange={(next) => onChange({ color: next })}
        />
        {duotone ? (
          <Slider
            min={5}
            max={100}
            step={5}
            value={tone || TONE}
            onValueChange={(next) => onChange({ tone: next as number })}
            className="gap-0"
          >
            <SliderLabel>Second tone</SliderLabel>
            <SliderValue>{(_, [value]) => `${value} %`}</SliderValue>
          </Slider>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
