"use client";

import {
  Button,
  CharacterCount,
  Field,
  FieldError,
  FieldLabel,
  type FormResult,
  InlineMessage,
  PromptSuggestion,
  PromptSuggestions,
  SettingsForm,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelTitle,
  Textarea,
  useFormSubmit,
} from "glowyx-ui";
import { CheckIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import type {
  AssistantSettings,
  examples as ourExamples,
  labels as ourLabels,
} from "./settings-assistant-data";
import { type AssistantActions, whyNot } from "./settings-assistant-save";

type Words = Pick<AssistantSettings, "about" | "manner">;
const names = ["about", "manner"] as const;

interface InstructionsPanelProps {
  words: Words;
  actions: Pick<AssistantActions, "save" | "tryIt">;
  examples: typeof ourExamples;
  /** What "Try it" asks. */
  question: string;
  maxLength: number;
  isSample: boolean;
  labels: typeof ourLabels;
  Heading: "h2";
  hidden: boolean;
}

/** What somebody has changed of `words`, and nothing else. */
const changedOf = (draft: Words, words: Words): Partial<Words> =>
  Object.fromEntries(
    names.filter((name) => draft[name] !== words[name]).map((name) => [name, draft[name]]),
  );

/** Two texts that are typed, so they wait for a button, and one answer to see what they do. */
export function InstructionsPanel({
  words: { about, manner },
  actions,
  examples,
  question,
  maxLength,
  isSample,
  labels,
  Heading,
  hidden,
}: InstructionsPanelProps) {
  const [saved, setSaved] = useState({ of: { about, manner }, is: { about, manner } });
  const [draft, setDraft] = useState<Words>({ about, manner });
  // Another tab has saved something. What is being typed here stays.
  if (saved.of.about !== about || saved.of.manner !== manner) {
    const newer = { about, manner };
    setSaved({ of: newer, is: newer });
    setDraft({ ...newer, ...changedOf(draft, saved.is) });
  }
  const write = (change: Partial<Words>) => setDraft((now) => ({ ...now, ...change }));

  const [tried, setTried] = useState<{ with: Words; answer: string }>();
  const { submit, pending, message } = useFormSubmit<Words, { answer: string }>(
    async (words, options): Promise<FormResult<{ answer: string }>> => {
      const answer = await actions.tryIt(words, options);
      if (answer.ok) return answer.data?.answer ? answer : { ok: false, message: labels.notTried };
      if (answer.canceled) return answer;
      return { ok: false, message: whyNot(answer, labels, labels.notTried) };
    },
    {
      offlineMessage: labels.notTried,
      onDone: (data, words) => setTried(data && { with: words, answer: data.answer }),
    },
  );
  const isOlder = tried && names.some((name) => tried.with[name] !== draft[name]);

  return (
    <SettingsForm
      id="instructions"
      hidden={hidden}
      labels={{
        ...labels.form,
        error: labels.error,
        saved: isSample ? labels.sample : labels.form.saved,
      }}
      onReset={() => setDraft(saved.is)}
      action={async (_, options) => {
        const answer = await actions.save(changedOf(draft, saved.is), options);
        if (!answer || answer.ok) setSaved(({ of }) => ({ of, is: draft }));
        return answer;
      }}
    >
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />}>{labels.instructions}</SettingsPanelTitle>
        <SettingsPanelDescription>{labels.instructionsText}</SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelBody>
        {names.map((name) => (
          <Field
            key={name}
            name={name}
            validate={(value) =>
              String(value).length > maxLength ? labels.tooLong(maxLength) : null
            }
          >
            <FieldLabel>{labels[name]}</FieldLabel>
            <Textarea
              rows={3}
              value={draft[name]}
              onValueChange={(value) => write({ [name]: value })}
            />
            <CharacterCount
              max={maxLength}
              unit="code-units"
              threshold={0.8}
              format={({ left }) => labels.left(left)}
              limitLabel={labels.limit(maxLength)}
            />
            <FieldError />
          </Field>
        ))}
        {examples.length > 0 && (
          <PromptSuggestions
            layout="scroll"
            size="sm"
            label={labels.examples}
            onSuggestionClick={(sentence) => {
              const { manner: text } = draft;
              const rest = text.split(sentence).map((part) => part.trim());
              // A second press takes it out again.
              write({
                manner: [...rest, rest.length > 1 ? "" : sentence].filter(Boolean).join("\n"),
              });
            }}
          >
            {examples.map(({ name, text }) => {
              const isTaken = draft.manner.includes(text);
              return (
                <PromptSuggestion
                  key={text}
                  value={text}
                  aria-pressed={isTaken}
                  icon={isTaken ? <CheckIcon /> : <PlusIcon />}
                >
                  {name}
                </PromptSuggestion>
              );
            })}
          </PromptSuggestions>
        )}
        <div className="flex min-w-0 flex-col items-start">
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-3 gap-y-1">
            <Button
              variant="outline"
              size="sm"
              loading={pending}
              onClick={() => submit(draft)}
              className="wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal"
            >
              {labels.tryIt}
            </Button>
            <span className="min-w-0 text-muted-foreground text-sm">{labels.tryItText}</span>
          </div>
          <InlineMessage
            size="md"
            tone="error"
            toneLabel={labels.error}
            live="polite"
            className="mt-3"
          >
            {message}
          </InlineMessage>
          <div role="status" className="w-full min-w-0">
            {tried && !message && (
              <dl className="wrap-anywhere mt-3 grid min-w-0 gap-3 rounded-lg bg-muted p-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">{labels.asked}</dt>
                  <dd>{question}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{labels.answered}</dt>
                  <dd className="whitespace-pre-line">{tried.answer}</dd>
                </div>
              </dl>
            )}
          </div>
          {isOlder && <p className="mt-2 text-muted-foreground text-sm">{labels.isOlder}</p>}
        </div>
      </SettingsPanelBody>
      <SettingsPanelFooter />
    </SettingsForm>
  );
}
