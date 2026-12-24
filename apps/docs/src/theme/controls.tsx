"use client";

import { cn } from "cn";
import {
  Button,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Field,
  FieldDescription,
  FieldLabel,
  Slider,
  SliderLabel,
  SliderValue,
  Switch,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { Moon, Shuffle, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { makerFonts } from "../generated/maker-fonts";
import { themeStarts } from "../generated/theme-starts";
import { chipClass, swatchClass, swatchRingClass, swatchToggleClass } from "../site/chosen";
import { ColorField } from "../site/color-field";
import { setMode, useDark } from "../site/theme-toggle";
import { explain } from "./explain.ts";
import type { Theme } from "./make-theme.ts";
import { defaultSettings, MAX_RADIUS, RADIUS_STEP, type ThemeSettings } from "./settings.ts";
import { leadsBack, type Shown } from "./shown.ts";
import { anyColour, starters } from "./starters.ts";

interface Choice {
  id: string;
  title: string;
}
interface Group<Row extends Choice = Choice> {
  title: string;
  items: readonly Row[];
}

const page: Choice = { id: defaultSettings.font, title: "Your page's own" };
const fontGroups: readonly Group[] = [
  { title: "", items: [page] },
  ...["Pairings", "Sans", "Serif", "Slab"].map((title) => ({
    title,
    items: makerFonts.filter(({ group }) => group === title),
  })),
].filter(({ items }) => items.length > 0);
const fonts = fontGroups.flatMap(({ items }) => items);

/** The circle of a colour. A gradient, because a pressed toggle loses its background colour in high contrast. */
function Swatch({ hex, className }: { hex: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(swatchClass, "size-5 shrink-0 rounded-full", className)}
      style={{ backgroundImage: `linear-gradient(${hex}, ${hex})` }}
    />
  );
}

/** One of a long list, found by typing. */
function Choose<Row extends Choice>({
  label,
  description,
  items,
  value,
  none,
  onChoose,
  children = (row) => row.title,
}: {
  label: string;
  description: string;
  items: readonly Row[] | readonly Group<Row>[];
  value: Row | undefined;
  none: string;
  onChoose: (id: string) => void;
  children?: (row: Row) => ReactNode;
}) {
  const option = (row: Row) => (
    <ComboboxItem key={row.id} value={row}>
      {children(row)}
    </ComboboxItem>
  );
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Combobox<Row>
        items={items as readonly Row[]}
        value={value ?? null}
        onValueChange={(row) => row && onChoose(row.id)}
        itemToStringLabel={(row) => row.title}
        itemToStringValue={(row) => row.id}
        isItemEqualToValue={(row, chosen) => row.id === chosen.id}
      >
        <ComboboxInput />
        <ComboboxContent>
          <ComboboxEmpty>{none}</ComboboxEmpty>
          <ComboboxList>
            {(entry: Row | Group<Row>) =>
              "items" in entry ? (
                <ComboboxGroup key={entry.title} items={entry.items}>
                  {entry.title && <ComboboxGroupLabel>{entry.title}</ComboboxGroupLabel>}
                  {entry.items.map(option)}
                </ComboboxGroup>
              ) : (
                option(entry)
              )
            }
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FieldDescription>{description}</FieldDescription>
    </Field>
  );
}

/** What the visitor chooses. It holds no theme itself; light and dark are the header's own state. */
export function Controls({
  shown,
  theme,
  fieldKey,
  onChange,
  onKeep,
  ready = true,
  children,
  className,
  ref,
}: {
  shown: Shown;
  /** What was made of the settings, for the sentence about the colour. */
  theme: Theme;
  /** Another number empties a mistake out of the colour's field. */
  fieldKey: number;
  onChange: (part: Partial<ThemeSettings>) => void;
  onKeep: (on: boolean) => void;
  /** Not while the address is still being read. */
  ready?: boolean;
  /** At the end. */
  children?: ReactNode;
  className?: string;
  ref?: React.Ref<HTMLFormElement>;
}) {
  const { settings, on } = shown;
  const dark = useDark();
  const start = themeStarts.find(({ id }) => id === settings.from);
  return (
    <form
      ref={ref}
      aria-label="Theme"
      data-needs-script=""
      data-ready={ready ? "" : undefined}
      onSubmit={(event) => event.preventDefault()}
      className={cn(
        "flex min-w-0 flex-col gap-6 md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:gap-x-12",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-6">
        {themeStarts.length > 1 && (
          <Choose
            label="Start from"
            description="Its surfaces stay when you change the colour."
            items={themeStarts}
            value={start}
            none="No theme has that name."
            onChoose={(from) => {
              const next = themeStarts.find(({ id }) => id === from);
              if (next) onChange({ from, brand: next.brand, radius: next.radius });
            }}
          >
            {({ title, brand }) => (
              <span className="flex items-center gap-2">
                <Swatch hex={brand} className="size-4" />
                {title}
              </span>
            )}
          </Choose>
        )}

        <div className="flex min-w-0 flex-col gap-3">
          <ColorField
            key={fieldKey}
            label="Brand colour"
            description="Any CSS colour: a hex, a name or oklch()."
            format="hex"
            value={settings.brand}
            onValueChange={(brand) => onChange({ brand })}
          />
          <ToggleGroup
            aria-label="Colours to start from"
            value={[settings.brand]}
            // Pressing the pressed one again leaves none, and there is always one.
            onValueChange={([hex]) => hex && onChange({ brand: hex })}
            className="-ms-1.5 flex-wrap gap-1"
          >
            {starters.map(({ name, hex }) => (
              <Toggle
                key={hex}
                value={hex}
                size="icon-sm"
                aria-label={name}
                title={name}
                className={swatchToggleClass}
              >
                <Swatch hex={hex} className={swatchRingClass} />
              </Toggle>
            ))}
          </ToggleGroup>
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => onChange({ brand: anyColour() })}
          >
            <Shuffle aria-hidden="true" /> Surprise me
          </Button>
          {/* The sentence changes with the outcome alone, so a dragged colour doesn't make it chatter. */}
          <p role="status" className="text-sm">
            {start && start.id !== defaultSettings.from && start.brand === settings.brand
              ? `These are ${start.title}'s own colours. Another brand colour changes its buttons, links and first glow.`
              : explain(theme)}
          </p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <Slider
          value={settings.radius}
          min={0}
          max={MAX_RADIUS}
          step={RADIUS_STEP}
          onValueChange={(radius) => onChange({ radius: radius as number })}
        >
          <SliderLabel>Radius in rem</SliderLabel>
          <SliderValue />
        </Slider>

        <Choose
          label="Font"
          description={
            settings.font === defaultSettings.font
              ? "Components use whatever font your page has."
              : "Free and open source, from npm."
          }
          items={fontGroups}
          value={fonts.find(({ id }) => id === settings.font)}
          none="No font has that name."
          onChoose={(font) => onChange({ font })}
        />

        <div className="flex flex-col gap-1.5">
          <span className="font-medium text-sm" id="show-in">
            Show it in
          </span>
          <ToggleGroup
            aria-labelledby="show-in"
            value={[dark ? "dark" : "light"]}
            onValueChange={([mode]) => mode && setMode(mode === "dark")}
            className="flex-wrap"
          >
            <Toggle value="light" className={chipClass}>
              <Sun aria-hidden="true" /> Light
            </Toggle>
            <Toggle value="dark" className={chipClass}>
              <Moon aria-hidden="true" /> Dark
            </Toggle>
          </ToggleGroup>
        </div>

        <Field>
          <FieldLabel>
            <Switch checked={on} onCheckedChange={(next) => onKeep(next)} /> Use it across these
            docs
          </FieldLabel>
          <FieldDescription className="ps-12">
            {leadsBack(shown)
              ? "You have kept another theme. Turning this on puts this one in its place."
              : "Kept in this browser. Reset brings the Glowyx theme back."}
          </FieldDescription>
        </Field>
        {children}
      </div>
    </form>
  );
}
