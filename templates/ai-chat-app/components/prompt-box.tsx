"use client";

import {
  Attachment,
  AttachmentInfo,
  AttachmentList,
  AttachmentMedia,
  AttachmentRemove,
  type ChatStatus,
  ModelPicker,
  PromptInput,
  PromptInputAttach,
  PromptInputHeader,
  type PromptInputProps,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputTextareaProps,
  PromptInputToolbar,
} from "glowyx-ui";
import { Lightbulb, Zap } from "lucide-react";
import { type RefObject, useState } from "react";
import { site } from "@/content/site";
import { isWay, ways } from "@/content/ways";
import { accepted, takeFiles, useFiles } from "@/lib/files";
import { limits } from "@/lib/limits";
import { set, useSettings } from "@/lib/settings";

const marks = { quick: <Zap />, thorough: <Lightbulb /> };
const models = ways.map((way) => ({ ...way, mark: marks[way.id] }));

interface PromptBoxProps
  extends Pick<PromptInputProps, "draftKey" | "onStop" | "label">,
    Pick<PromptInputTextareaProps, "placeholder" | "autoFocus" | "minRows"> {
  /** Asks. `false` says that it couldn't, and the words come back. */
  onAsk: (text: string, files: readonly string[]) => boolean;
  status?: ChatStatus;
  /** Files of this browser that go along at first, by id. */
  files?: readonly string[];
  field?: RefObject<HTMLTextAreaElement | null>;
}

/** Where one asks: the words, the files that go along, and the way of answering. */
export function PromptBox({
  onAsk,
  status = "idle",
  files: first = [],
  field,
  placeholder = "Ask the papers",
  autoFocus,
  minRows,
  ...props
}: PromptBoxProps) {
  const { files: own } = useFiles();
  const { way, send } = useSettings();
  const [ids, setIds] = useState(first);
  const [trouble, setTrouble] = useState("");
  const files = ids.flatMap((id) => own.find((file) => file.id === id) ?? []);
  const isBusy = status === "submitted" || status === "streaming";

  async function take(chosen: File[], rejected: File[]) {
    let weight = files.reduce((sum, { size }) => sum + size, 0);
    const fitting = chosen.slice(0, limits.files - files.length).filter(({ size }) => {
      if (size > limits.file) return true;
      weight += size;
      return weight <= limits.allFiles;
    });
    const { files: taken, refused, kept } = await takeFiles(fitting);
    setIds((all) => [...all, ...taken.map(({ id }) => id)]);
    const notes = [
      ...rejected.map(
        ({ name }) => `${name} isn't a file of text, and only those can be read here.`,
      ),
      ...refused.map(({ name, why }) => `${name} wasn't taken: ${why}.`),
      ...(fitting.length < chosen.length
        ? [
            `With one question go ${limits.files} files at most, and ${limits.allFiles / 1_000_000} MB together.`,
          ]
        : []),
      ...(kept ? [] : ["This browser keeps no files. They go along until you close the page."]),
    ];
    setTrouble(notes.join(" "));
  }

  return (
    <div>
      <PromptInput
        {...props}
        status={status}
        submitOn={send}
        accept={accepted}
        onFiles={(chosen, { rejected }) => void take(chosen, rejected)}
        dropOnPage
        pasteAsFileFrom={4000}
        onPasteUndo={() => setIds((all) => all.slice(0, -1))}
        onSubmit={({ text }) => {
          if (
            !onAsk(
              text,
              files.map(({ id }) => id),
            )
          )
            return false;
          setIds([]);
          setTrouble("");
        }}
        className="rounded-xl"
      >
        {files.length > 0 && (
          <PromptInputHeader>
            <AttachmentList
              label="Files that go along"
              onEmptyFocus={() => field?.current?.focus()}
            >
              {files.map(({ id, name, size }) => (
                <Attachment
                  key={id}
                  name={name}
                  bytes={size}
                  variant="row"
                  size="sm"
                  locale={site.locale}
                  onRemove={() => setIds((all) => all.filter((each) => each !== id))}
                >
                  <AttachmentMedia />
                  <AttachmentInfo />
                  <AttachmentRemove label={`Leave ${name} out`} />
                </Attachment>
              ))}
            </AttachmentList>
          </PromptInputHeader>
        )}
        <PromptInputTextarea
          ref={field}
          label="Your question"
          placeholder={
            files.length > 0
              ? `Ask something about ${files.length === 1 ? "this file" : "these files"}`
              : placeholder
          }
          autoFocus={autoFocus}
          maxLength={limits.question}
          minRows={minRows}
        />
        <PromptInputToolbar>
          <PromptInputAttach tooltip="Attach, drop or paste files of text" />
          <ModelPicker
            models={models}
            value={way}
            onValueChange={(id) => isWay(id) && set({ way: id })}
            disabled={isBusy}
            labels={{
              title: "How to answer",
              trigger: (name) => `How to answer: ${name}`,
              placeholder: "How to answer",
            }}
          />
          <PromptInputSubmit sendLabel="Ask" />
        </PromptInputToolbar>
      </PromptInput>
      <p role="status" className="wrap-anywhere px-4 text-destructive text-sm not-empty:pt-2">
        {trouble}
      </p>
    </div>
  );
}
