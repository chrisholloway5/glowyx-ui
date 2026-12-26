"use client";

import {
  Attachment,
  AttachmentInfo,
  AttachmentList,
  AttachmentMedia,
  AttachmentRemove,
  Button,
  type ChatStatus,
  checkFiles,
  formatBytes,
  type ModelPickerModel,
  type ModelPickerProps,
  PromptInput,
  PromptInputAttach,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  type UsePromptInputReturn,
  usePromptInput,
} from "glowyx-ui";
import { type RefObject, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { Labels } from "./ai-chat-data";
import { later } from "./ai-chat-later";

/** Nobody chooses before the page is there. Until then a button that can't be pressed yet names the choice in its place. */
const Models = later<ModelPickerProps>(
  () => import("./ai-chat-models").then((file) => file.Models),
  ({ models, value, labels }) => {
    const name = models.find(({ id }) => id === value)?.name ?? "";
    return (
      <Button
        size="sm"
        variant="ghost"
        disabled
        aria-busy="true"
        aria-label={labels?.trigger?.(name)}
        data-slot="ai-chat-models-waiting"
        className="min-w-0 max-w-64 gap-1.5 ps-1.5 pe-2"
      >
        <span aria-hidden="true" className="size-5 shrink-0 rounded-[33%] bg-muted" />
        <span className="truncate">{name}</span>
        <span className="w-3.5 shrink-0" />
      </Button>
    );
  },
);

export interface FileRules {
  /** As on a file input: endings and types, with commas between them. */
  accept: string;
  /** In bytes. */
  maxSize: number;
  /** With one question. */
  maxFiles: number;
}

interface Held {
  id: string;
  file: File;
  status: "processing" | "ready" | "error";
}

/** Whether the browser still gets at the file. One that was moved or changed after it was chosen fails here. */
const firstByte = (file: File): Promise<unknown> => file.slice(0, 1).arrayBuffer();

export interface PromptProps {
  /** The conversation it belongs to. Each keeps its own unsent words and files. */
  chat: string;
  status: ChatStatus;
  /** Gives `false`, or a promise of it, for what couldn't be sent. */
  onAsk: (text: string, files: readonly File[]) => unknown;
  onStop: () => void;
  rules: FileRules | null;
  readFile?: ((file: File, signal: AbortSignal) => Promise<unknown>) | undefined;
  models: readonly ModelPickerModel[];
  model: string | null;
  onModelChange: (model: string) => void;
  /** Reaches into the box from outside, as for the questions to begin with. */
  box: RefObject<UsePromptInputReturn | null>;
  /** The id of the text box, for a link that skips to it. */
  id: string;
  locale: string;
  labels: Labels;
}

/** Where one asks: the words, the files that go along, and the way of answering. */
export function Prompt({
  chat,
  status,
  onAsk,
  onStop,
  rules,
  readFile = firstByte,
  models,
  model,
  onModelChange,
  box,
  id,
  locale,
  labels,
}: PromptProps) {
  const [held, setHeld] = useState<Readonly<Record<string, readonly Held[]>>>({});
  const [trouble, setTrouble] = useState<{ chat: string; text: string } | null>(null);
  const readers = useRef(new Map<string, AbortController>());
  const nextId = useRef(0);
  const files = held[chat] ?? [];

  useEffect(() => {
    const { current: all } = readers;
    return () => {
      for (const reader of all.values()) reader.abort();
    };
  }, []);

  const say = (text: string) => setTrouble(text ? { chat, text } : null);
  const change = (file: string, status: Held["status"]) =>
    setHeld((all) => ({
      ...all,
      [chat]: (all[chat] ?? []).map((one) => (one.id === file ? { ...one, status } : one)),
    }));

  async function read({ id: name, file }: Pick<Held, "id" | "file">) {
    const reader = new AbortController();
    readers.current.set(name, reader);
    change(name, "processing");
    try {
      await readFile(file, reader.signal);
      if (!reader.signal.aborted) change(name, "ready");
    } catch {
      if (!reader.signal.aborted) change(name, "error");
    }
  }

  function take(chosen: readonly File[], rejected: readonly File[]) {
    if (!rules) {
      say(labels.noFiles);
      return;
    }
    const { accepted, refused } = checkFiles(chosen, {
      ...rules,
      current: files.map(({ file }) => file),
    });
    const most = (problem: string) =>
      problem === "too-many" ? String(rules.maxFiles) : formatBytes(rules.maxSize, { locale });
    say(
      [
        ...rejected.map((file) => labels.refused(file.name, "type", "")),
        ...refused.map(({ file, problem }) => labels.refused(file.name, problem, most(problem))),
      ].join(" "),
    );
    const added = accepted.map((file) => {
      nextId.current += 1;
      return { id: `file-${nextId.current}`, file, status: "processing" as const };
    });
    setHeld((all) => ({ ...all, [chat]: [...(all[chat] ?? []), ...added] }));
    for (const one of added) void read(one);
  }

  function remove(file: string) {
    readers.current.get(file)?.abort();
    readers.current.delete(file);
    setHeld((all) => ({ ...all, [chat]: (all[chat] ?? []).filter((one) => one.id !== file) }));
    say("");
  }

  function ask(text: string): unknown {
    const broken = files.find((one) => one.status === "error");
    if (broken) {
      say(labels.brokenFile(broken.file.name));
      return false;
    }
    if (files.some((one) => one.status === "processing")) {
      say(labels.waitForFiles);
      return false;
    }
    say("");
    const clear = () =>
      setHeld((all) => Object.fromEntries(Object.entries(all).filter(([id]) => id !== chat)));
    const sent = onAsk(
      text,
      files.map(({ file }) => file),
    );
    const end = (answer: unknown) => {
      if (answer === false) say(labels.notSent);
      else clear();
      return answer;
    };
    // An error is one more way to say that it wasn't sent.
    return sent instanceof Promise ? sent.then(end, () => end(false)) : end(sent);
  }

  return (
    <div className="min-w-0">
      <PromptInput
        label={labels.box}
        status={status}
        onStop={onStop}
        draftKey={`ai-chat-${chat}`}
        accept={rules?.accept}
        // Without it a file that is dropped here would open in place of the page, where none are allowed too.
        onFiles={(chosen, { rejected }) => take(chosen, rejected)}
        dropOnPage
        onSubmit={({ text }) => ask(text)}
      >
        <Reach box={box} />
        {files.length > 0 && (
          <PromptInputHeader>
            <AttachmentList label={labels.going} onEmptyFocus={() => box.current?.focus()}>
              {files.map((one) => (
                <Attachment
                  key={one.id}
                  name={one.file.name}
                  bytes={one.file.size}
                  type={one.file.type}
                  variant="row"
                  size="sm"
                  status={one.status}
                  error={labels.unreadable}
                  onRetry={() => read(one)}
                  onRemove={() => remove(one.id)}
                  locale={locale}
                  labels={{ ...labels.file, retry: labels.retryFile, remove: labels.remove }}
                >
                  <AttachmentMedia />
                  <AttachmentInfo />
                  <AttachmentRemove />
                </Attachment>
              ))}
            </AttachmentList>
          </PromptInputHeader>
        )}
        <PromptInputTextarea
          id={id}
          label={labels.box}
          placeholder={labels.placeholder}
          submitHint={labels.keys}
        />
        <PromptInputToolbar>
          {rules && <PromptInputAttach label={labels.attach} tooltip={labels.attachHint} />}
          {models.length > 0 && (
            <Models
              models={models}
              value={model}
              onValueChange={onModelChange}
              locale={locale}
              labels={labels.model}
            />
          )}
          <PromptInputSubmit sendLabel={labels.send} stopLabel={labels.stop} />
        </PromptInputToolbar>
      </PromptInput>
      <p role="status" className="wrap-anywhere m-0 px-4 text-destructive text-sm not-empty:pt-2">
        {trouble?.chat === chat ? trouble.text : ""}
      </p>
    </div>
  );
}

/** Only what stands in a PromptInput gets at its text. This hands it out. */
function Reach({ box }: Pick<PromptProps, "box">) {
  const prompt = usePromptInput();
  useImperativeHandle(box, () => prompt, [prompt]);
  return null;
}
