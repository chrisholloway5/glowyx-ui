import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { CircleAlertIcon, CircleCheckIcon, CircleHelpIcon, UploadIcon } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { Button } from "../components/ui/button.js";
import type { CertificateFieldLabels } from "../components/ui/certificate-field.js";
import { CopyButton } from "../components/ui/copy-button.js";
import {
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
} from "../components/ui/description-list.js";
import { Textarea } from "../components/ui/textarea.js";
import { useFileDrop } from "../hooks/use-file-drop.js";
import { useIsomorphicLayoutEffect } from "../hooks/use-isomorphic-layout-effect.js";
import type { CertificateInfo } from "./certificate-field-read.js";

/**
 * A field of the form that holds the text and writes it nowhere into the page. Without autocomplete
 * the browser keeps none of it: some write each field down, to fill it in again after a new load.
 */
export function Sent({
  name,
  value,
  disabled,
}: {
  name: string;
  value: string;
  disabled: boolean;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  useIsomorphicLayoutEffect(() => {
    if (field.current) field.current.value = value;
  });
  return (
    <textarea
      ref={field}
      name={name}
      disabled={disabled}
      hidden
      readOnly
      autoComplete="off"
      data-slot="certificate-field-sent"
    />
  );
}

const noteClasses = "flex items-start gap-1.5 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0";

/** One line that says how something stands, with a sign beside the words. */
export function Note({
  slot,
  good,
  id,
  children,
}: {
  slot: string;
  good?: boolean | "unknown" | undefined;
  id?: string | undefined;
  children: ReactNode;
}) {
  const Icon = good === "unknown" ? CircleHelpIcon : good ? CircleCheckIcon : CircleAlertIcon;
  return (
    <p
      id={id}
      data-slot={`certificate-field-${slot}`}
      className={cn(noteClasses, good === false && "text-destructive forced-colors:text-inherit")}
    >
      <Icon aria-hidden="true" data-slot="certificate-field-sign" />
      <span
        data-slot="certificate-field-words"
        suppressHydrationWarning
        className="wrap-anywhere min-w-0"
      >
        {children}
      </span>
    </p>
  );
}

/** What a certificate says, as a list. */
export function Facts({
  info,
  words,
  day,
}: {
  info: CertificateInfo;
  words: CertificateFieldLabels;
  day: (instant: string) => string;
}) {
  const rows: [string, string, string?][] = [
    [words.subject, info.subject],
    [words.issuer, info.issuer],
    [words.names, info.names.join("\n")],
    [words.from, day(info.from)],
    [words.to, day(info.to)],
    [words.serial, info.serial, info.serial],
  ];
  if (info.fingerprint) rows.push([words.fingerprint, info.fingerprint, info.fingerprint]);
  return (
    <DescriptionList data-slot="certificate-field-facts" layout="stacked" size="sm">
      {rows.map(([term, text, copy]) => (
        <DescriptionItem key={term}>
          <DescriptionTerm>{term}</DescriptionTerm>
          <DescriptionValue>
            <bdi
              data-slot="certificate-field-fact"
              suppressHydrationWarning
              className={cn("whitespace-pre-line", copy && "break-all font-mono")}
              dir={copy ? "ltr" : undefined}
            >
              {text || words.unknown}
            </bdi>
            {copy && (
              <CopyButton
                size="xs"
                value={copy}
                label={words.copy(term)}
                copiedLabel={words.copied}
                errorLabel={words.notCopied}
              />
            )}
          </DescriptionValue>
        </DescriptionItem>
      ))}
    </DescriptionList>
  );
}

/** A field for one text, with a button for a file and a place to drop one. */
export function Entry({
  part,
  text,
  label,
  problem,
  size,
  required,
  disabled,
  readOnly,
  choose,
  onText,
  onFile,
  onLeave,
}: {
  part: "certificate" | "key";
  text: string;
  label: string;
  problem: string | undefined;
  size: "sm" | "md" | "lg";
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  choose: string;
  onText: (text: string) => void;
  onFile: (file: File) => void;
  onLeave: () => void;
}) {
  const id = useId();
  const zone = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const usable = !disabled && !readOnly;
  const { over } = useFileDrop(zone, {
    onFiles: ([file]) => file && onFile(file),
    multiple: false,
    paste: true,
    enabled: usable,
  });
  // React writes the value of a field into the page's HTML too, where others can read it: not half a key.
  const secret = part === "key";
  useIsomorphicLayoutEffect(() => {
    if (secret && field.current && field.current.value !== text) field.current.value = text;
  });
  // The browser keeps a form from being sent while the text is wrong.
  useEffect(() => field.current?.setCustomValidity(problem ?? ""), [problem]);
  return (
    <div
      ref={zone}
      data-slot="certificate-field-entry"
      data-over={over ? "" : undefined}
      className="grid gap-2 rounded-lg data-over:outline-2 data-over:outline-ring data-over:outline-dashed"
    >
      <label
        id={`${id}-label`}
        data-slot="certificate-field-label"
        htmlFor={id}
        className="font-medium"
      >
        {label}
      </label>
      {/* In a Field, Base UI would give both texts the Field's one label and id. */}
      <BaseField.Root data-slot="certificate-field-box" className="grid">
        <Textarea
          ref={field}
          id={id}
          value={secret ? undefined : text}
          onChange={(event) => onText(event.target.value)}
          onBlur={onLeave}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-problem` : undefined}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          dir="ltr"
          rows={size === "sm" ? 3 : 5}
          className="break-all font-mono text-xs"
        />
      </BaseField.Root>
      {!readOnly && (
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          // By the label: the field itself would give its text, and half a key was read out.
          aria-describedby={`${id}-label`}
          data-slot="certificate-field-choose"
          data-part={part}
          className="justify-self-start"
          onClick={() => input.current?.click()}
        >
          <UploadIcon aria-hidden="true" data-slot="certificate-field-choose-icon" />
          {choose}
        </Button>
      )}
      <input
        ref={input}
        type="file"
        hidden
        data-slot="certificate-field-file"
        accept=".pem,.crt,.cer,.key,.txt"
        onChange={({ target }) => {
          const file = target.files?.[0];
          target.value = "";
          if (file) onFile(file);
        }}
      />
      {problem && (
        <Note slot="problem" id={`${id}-problem`} good={false}>
          {problem}
        </Note>
      )}
    </div>
  );
}
