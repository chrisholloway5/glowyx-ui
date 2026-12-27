"use client";

import { cn } from "cn";
import {
  InlineMessage,
  ModelPicker,
  SettingsList,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelHeader,
  SettingsPanelLock,
  SettingsPanelTitle,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowLabel,
  Switch,
  useSettingsLock,
} from "glowyx-ui";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import {
  type AssistantModel,
  type AssistantSettings,
  type AssistantTool,
  type Memory,
  examples as ourExamples,
  labels as ourLabels,
  locale as ourLocale,
  maxLength as ourMaxLength,
  memories as ourMemories,
  models as ourModels,
  question as ourQuestion,
  settings as ourSettings,
  timeZone as ourTimeZone,
  tools as ourTools,
} from "./settings-assistant-data";
import { InstructionsPanel } from "./settings-assistant-instructions";
import { MemoryPanel } from "./settings-assistant-memory";
import { pretend } from "./settings-assistant-sample";
import { type AssistantActions, useSaved } from "./settings-assistant-save";
import { ToolsPanel } from "./settings-assistant-tools";

export type { AssistantActions } from "./settings-assistant-save";

export interface SettingsAssistantProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** What is saved now. */
  settings?: AssistantSettings;
  /** Everything it remembers about whoever looks, the newest first. */
  memories?: readonly Memory[];
  models?: readonly AssistantModel[];
  /** The model that was chosen is gone, and another one answers in its place. */
  replaced?: { name: string; by: string; at: string } | null;
  tools?: readonly AssistantTool[];
  /** It is off for the whole workspace: who has decided that, and perhaps what to do. */
  locked?: { reason: ReactNode; action?: ReactNode } | null;
  /** Sentences to take. An empty list offers none. */
  examples?: typeof ourExamples;
  /** What "Try it" asks. */
  question?: string;
  /** How long each of the two texts may be. */
  maxLength?: number;
  /** Without them the section says that it is a sample. */
  actions?: AssistantActions;
  /** The level of the titles. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
  /** Whose clock the days go by. */
  timeZone?: string;
}

interface OnOffProps {
  isOn: boolean;
  isLocked: boolean;
  onChange: (isOn: boolean) => void;
  labels: typeof ourLabels;
}

/** The one switch that ends all of it. In a component of its own, since it asks the panel for its lock. */
function OnOff({ isOn, isLocked, onChange, labels }: OnOffProps) {
  return (
    <SettingsList variant="plain">
      <SettingsRow name="isOn">
        <SettingsRowLabel>{labels.isOn}</SettingsRowLabel>
        <SettingsRowDescription>
          {isLocked ? labels.whenLocked : isOn ? labels.whenOn : labels.whenOff}
        </SettingsRowDescription>
        <SettingsRowControl>
          <Switch {...useSettingsLock()} checked={isOn} onCheckedChange={onChange} />
        </SettingsRowControl>
      </SettingsRow>
    </SettingsList>
  );
}

/** What the assistant in a product may do, see and remember, and how to make it stop. */
export function SettingsAssistant({
  settings = ourSettings,
  memories = ourMemories,
  models = ourModels,
  replaced = null,
  tools = ourTools,
  locked = null,
  examples = ourExamples,
  question = ourQuestion,
  maxLength = ourMaxLength,
  actions,
  headingLevel = 2,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  className,
  ...props
}: SettingsAssistantProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";
  const isSample = actions === undefined;
  const server = actions ?? pretend;

  const { about, manner, tools: chosen, ...switches } = settings;
  // Nobody waits for these once the page is left: what was pressed is saved all the same.
  const { signal } = new AbortController();
  const main = useSaved(
    switches,
    (change) => server.save(change, { signal }),
    labels,
    (key, value) =>
      isSample
        ? labels.sample
        : key === "isOn"
          ? value
            ? labels.isOnAgain
            : labels.isOff
          : labels.counts,
  );
  const touch = useSaved(
    chosen,
    (change) => server.save({ tools: change as AssistantSettings["tools"] }, { signal }),
    labels,
    () => (isSample ? labels.sample : labels.counts),
  );
  const newsOf = (said: typeof main.said) => (
    <InlineMessage
      size="md"
      tone={said?.isWrong ? "error" : isSample ? "info" : "success"}
      toneLabel={said?.isWrong ? labels.error : undefined}
      live="polite"
    >
      {said?.text}
    </InlineMessage>
  );
  const newsFor = (key: string) => newsOf(main.said?.key === key ? main.said : undefined);

  const { isOn, model, remembers } = main.now;
  // The panels are hidden by it and not taken away: what was typed and not saved is there once it is on again.
  const isOff = locked !== null || !isOn;
  const nameOf = (id: string) => models.find((one) => one.id === id)?.name ?? id;
  const panel = { isSample, labels, Heading };

  return (
    <div
      {...props}
      className={cn(
        "wrap-break-word mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-6 text-foreground",
        className,
      )}
    >
      <SettingsPanel id="assistant">
        <SettingsPanelHeader>
          <SettingsPanelTitle render={<Heading />}>{labels.onOff}</SettingsPanelTitle>
          <SettingsPanelDescription>{labels.onOffText}</SettingsPanelDescription>
        </SettingsPanelHeader>
        {locked && <SettingsPanelLock {...locked} />}
        <SettingsPanelBody>
          <OnOff
            isOn={!isOff}
            isLocked={locked !== null}
            onChange={(next) => main.set("isOn", next)}
            labels={labels}
          />
          {newsFor("isOn")}
        </SettingsPanelBody>
      </SettingsPanel>
      <InstructionsPanel
        {...panel}
        {...{ examples, question, maxLength }}
        words={{ about, manner }}
        actions={server}
        hidden={isOff}
      />
      <SettingsPanel id="model" hidden={isOff}>
        <SettingsPanelHeader>
          <SettingsPanelTitle render={<Heading />}>{labels.model}</SettingsPanelTitle>
          <SettingsPanelDescription>{labels.modelText}</SettingsPanelDescription>
        </SettingsPanelHeader>
        <SettingsPanelBody>
          {replaced && model === replaced.by && (
            <InlineMessage size="md" tone="info">
              <span suppressHydrationWarning>
                {labels.replaced(
                  replaced.name,
                  nameOf(replaced.by),
                  new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone }).format(
                    new Date(replaced.at),
                  ),
                )}
              </span>
            </InlineMessage>
          )}
          <SettingsList variant="plain">
            <SettingsRow name="model">
              <SettingsRowLabel>{labels.modelName}</SettingsRowLabel>
              <SettingsRowDescription>
                {models.find(({ id }) => id === model)?.cost ?? labels.noCost}
              </SettingsRowDescription>
              <SettingsRowControl>
                <ModelPicker
                  models={models}
                  value={model}
                  onValueChange={(next) => main.set("model", next)}
                  labels={labels.picker}
                  locale={locale}
                />
              </SettingsRowControl>
            </SettingsRow>
          </SettingsList>
          {newsFor("model")}
        </SettingsPanelBody>
      </SettingsPanel>
      <MemoryPanel
        {...panel}
        {...{ memories, remembers, isOff, locale, timeZone }}
        onRemembers={(next) => main.set("remembers", next)}
        news={newsFor("remembers")}
        actions={server}
      />
      <ToolsPanel
        {...{ tools, labels, Heading }}
        chosen={touch.now}
        onChoose={touch.set}
        news={newsOf(touch.said)}
        hidden={isOff}
      />
      <SettingsPanel>
        <SettingsPanelHeader>
          <SettingsPanelTitle render={<Heading />}>{labels.chats}</SettingsPanelTitle>
        </SettingsPanelHeader>
        <SettingsPanelBody>
          {labels.chatsText.map((text) => (
            <p key={text} className="text-sm">
              {text}
            </p>
          ))}
        </SettingsPanelBody>
      </SettingsPanel>
    </div>
  );
}
