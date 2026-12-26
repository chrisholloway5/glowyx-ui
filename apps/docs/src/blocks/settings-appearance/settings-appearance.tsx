"use client";

import { cn } from "cn";
import {
  Button,
  ChoiceCardGroup,
  ChoiceCardMedia,
  ChoiceCardTitle,
  ColorSwatchPicker,
  Field,
  FieldDescription,
  FieldLabel,
  type FormResult,
  InlineMessage,
  RadioCard,
  RadioGroup,
  SegmentedControl,
  SegmentedControlItem,
  SettingsList,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelTitle,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowLabel,
  Switch,
  useMediaQuery,
} from "glowyx-ui";
import { type ComponentPropsWithoutRef, useRef, useState } from "react";
import {
  type Appearance,
  type Look,
  appearance as ourAppearance,
  brands as ourBrands,
  example as ourExample,
  labels as ourLabels,
  languages as ourLanguages,
  preview as ourPreview,
} from "./settings-appearance-data";
import { FormatsPanel } from "./settings-appearance-formats";
import { LookPreview, ModePicture } from "./settings-appearance-preview";

/** What your server said. Nothing in return counts as a success. */
// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
type Answer = Promise<FormResult<never> | void> | void;

export interface SettingsAppearanceProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "onChange"> {
  /** What is chosen now. */
  appearance?: Appearance;
  /** What "back to how it was at first" goes back to. */
  defaults?: Appearance;
  /** Runs with everything that is chosen, at once. Without it the section says that it is a sample. */
  onChange?: (next: Appearance, where: { isEverywhere: boolean }) => Answer;
  /** Whether it is kept in the account. `null` is for somebody who isn't signed in. */
  isEverywhere?: boolean | null;
  brands?: typeof ourBrands;
  languages?: typeof ourLanguages;
  preview?: typeof ourPreview;
  example?: typeof ourExample;
  /** The level of the titles. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
}

const modes = ["system", "light", "dark"] as const;
const texts = ["small", "normal", "large", "largest"] as const;
const densities = ["compact", "normal", "touch"] as const;

/** How the app looks for one person, with a small window that follows each choice. */
export function SettingsAppearance({
  appearance = ourAppearance,
  defaults = ourAppearance,
  onChange,
  isEverywhere: givenEverywhere = true,
  brands = ourBrands,
  languages = ourLanguages,
  preview = ourPreview,
  example = ourExample,
  headingLevel = 2,
  labels: ownLabels,
  className,
  ...props
}: SettingsAppearanceProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";

  // What was chosen here counts until the page hears of something newer.
  const [last, setLast] = useState({ of: appearance, is: appearance });
  const known = last.of === appearance ? last.is : appearance;
  const [everywhere, setEverywhere] = useState({ of: givenEverywhere, is: givenEverywhere });
  const isEverywhere = everywhere.of === givenEverywhere ? everywhere.is : givenEverywhere;

  const [said, setSaid] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const turn = useRef(0);
  const save = async (next: Appearance, where: boolean | null, words = "") => {
    setLast({ of: appearance, is: next });
    setEverywhere({ of: givenEverywhere, is: where });
    setProblem(null);
    if (!onChange) {
      setSaid(labels.sample);
      return;
    }
    setSaid(words);
    turn.current += 1;
    const mine = turn.current;
    setIsSaving(true);
    let answer: Awaited<Answer>;
    try {
      answer = await onChange(next, { isEverywhere: where === true });
    } catch {
      answer = { ok: false };
    }
    // Another choice has been made meanwhile, and its answer is the one that counts.
    if (mine !== turn.current) return;
    setIsSaving(false);
    if (answer && !answer.ok) {
      setSaid("");
      setProblem(answer.message ?? labels.notSaved);
    }
  };
  const change = (part: Partial<Appearance>) => save({ ...known, ...part }, isEverywhere);

  const wantsContrast = useMediaQuery("(prefers-contrast: more)");
  const wantsStill = useMediaQuery("(prefers-reduced-motion: reduce)");
  const brand = brands.find((one) => one.brand === known.brand);

  return (
    <div
      {...props}
      className={cn(
        "wrap-break-word @container/appearance mx-auto w-full min-w-0 max-w-5xl text-foreground",
        className,
      )}
    >
      <div className="grid min-w-0 gap-6 @4xl/appearance:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 @4xl/appearance:order-2">
          <div className="sticky top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)]">
            <LookPreview look={known} preview={preview} label={labels.preview} />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <SettingsPanel id="theme">
            <SettingsPanelHeader>
              <SettingsPanelTitle render={<Heading />}>{labels.theme}</SettingsPanelTitle>
              <SettingsPanelDescription>{labels.themeText}</SettingsPanelDescription>
            </SettingsPanelHeader>
            <SettingsPanelBody>
              <RadioGroup
                aria-label={labels.theme}
                value={known.mode}
                onValueChange={(mode) => change({ mode: mode as Look["mode"] })}
              >
                <ChoiceCardGroup columns={3} minWidth="5.5rem">
                  {modes.map((mode) => (
                    <RadioCard key={mode} value={mode} size="sm" layout="stack" indicator="none">
                      <ChoiceCardMedia variant="picture">
                        <ModePicture mode={mode} />
                      </ChoiceCardMedia>
                      <ChoiceCardTitle>{labels.modes[mode]}</ChoiceCardTitle>
                    </RadioCard>
                  ))}
                </ChoiceCardGroup>
              </RadioGroup>
              {brands.length > 0 && (
                <Field name="brand">
                  <FieldLabel nativeLabel={false} render={<span />}>
                    {labels.brand}
                  </FieldLabel>
                  <ColorSwatchPicker
                    colors={brands.map(({ name, color }) => ({ name, value: color }))}
                    value={brand?.color ?? null}
                    onValueChange={(color) =>
                      change({ brand: brands.find((one) => one.color === color)?.brand ?? null })
                    }
                  />
                  <FieldDescription>{labels.brandText}</FieldDescription>
                </Field>
              )}
            </SettingsPanelBody>
          </SettingsPanel>

          <SettingsPanel>
            <SettingsPanelHeader>
              <SettingsPanelTitle render={<Heading />}>{labels.reading}</SettingsPanelTitle>
            </SettingsPanelHeader>
            <SettingsPanelBody>
              <Field id="text-size" name="text">
                <FieldLabel nativeLabel={false} render={<span />}>
                  {labels.text}
                </FieldLabel>
                <SegmentedControl
                  size="sm"
                  value={known.text}
                  onValueChange={(text) => change({ text })}
                >
                  {texts.map((text) => (
                    <SegmentedControlItem key={text} value={text}>
                      {labels.texts[text]}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
                <FieldDescription>{labels.textText}</FieldDescription>
              </Field>
              <Field name="density">
                <FieldLabel nativeLabel={false} render={<span />}>
                  {labels.density}
                </FieldLabel>
                <SegmentedControl
                  size="sm"
                  value={known.density}
                  onValueChange={(density) => change({ density })}
                >
                  {densities.map((density) => (
                    <SegmentedControlItem key={density} value={density}>
                      {labels.densities[density]}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
                <FieldDescription>{labels.densityText}</FieldDescription>
              </Field>
              <SettingsList variant="separated">
                <SettingsRow name="contrast">
                  <SettingsRowLabel>{labels.contrast}</SettingsRowLabel>
                  <SettingsRowDescription>
                    {wantsContrast ? labels.contrastByDevice : labels.contrastText}
                  </SettingsRowDescription>
                  <SettingsRowControl>
                    <Switch
                      checked={known.hasMoreContrast || wantsContrast}
                      readOnly={wantsContrast}
                      onCheckedChange={(hasMoreContrast) => change({ hasMoreContrast })}
                    />
                  </SettingsRowControl>
                </SettingsRow>
                <SettingsRow id="motion" name="motion">
                  <SettingsRowLabel>{labels.motion}</SettingsRowLabel>
                  <SettingsRowDescription>
                    {wantsStill ? labels.motionByDevice : labels.motionText}
                  </SettingsRowDescription>
                  <SettingsRowControl>
                    <Switch
                      checked={known.hasLessMotion || wantsStill}
                      readOnly={wantsStill}
                      onCheckedChange={(hasLessMotion) => change({ hasLessMotion })}
                    />
                  </SettingsRowControl>
                </SettingsRow>
              </SettingsList>
            </SettingsPanelBody>
          </SettingsPanel>

          <FormatsPanel
            formats={known}
            onChange={change}
            languages={languages}
            example={example}
            labels={labels}
            Heading={Heading}
          />

          <SettingsPanel aria-label={labels.where}>
            <SettingsPanelBody>
              <SettingsList variant="plain">
                <SettingsRow name="isEverywhere">
                  <SettingsRowLabel>{labels.where}</SettingsRowLabel>
                  <SettingsRowDescription>
                    {isEverywhere === null
                      ? labels.whereSignedOut
                      : isEverywhere
                        ? labels.whereOn
                        : labels.whereOff}
                  </SettingsRowDescription>
                  <SettingsRowControl>
                    <Switch
                      checked={isEverywhere === true}
                      disabled={isEverywhere === null}
                      onCheckedChange={(on) => save(known, on)}
                    />
                  </SettingsRowControl>
                </SettingsRow>
              </SettingsList>
            </SettingsPanelBody>
            <SettingsPanelFooter
              note={
                <InlineMessage
                  size="md"
                  tone={problem ? "error" : onChange ? "success" : "info"}
                  toneLabel={problem ? labels.error : undefined}
                  live="polite"
                  className="empty:hidden"
                >
                  {problem ?? said}
                </InlineMessage>
              }
            >
              {problem && (
                <Button size="sm" loading={isSaving} onClick={() => change({})} className={breaks}>
                  {labels.again}
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => save(defaults, isEverywhere, labels.wasReset)}
                className={breaks}
              >
                {labels.reset}
              </Button>
            </SettingsPanelFooter>
          </SettingsPanel>
        </div>
      </div>
    </div>
  );
}

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";
