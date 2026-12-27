"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { CircleAlertIcon, CircleCheckIcon, CircleHelpIcon, UploadIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFileDrop } from "../../hooks/use-file-drop.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { CertificateInfo } from "../../lib/certificate-field-read.js";
import { epochOf, type InstantLike, type TimeZoneId } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { CopyButton } from "./copy-button.js";
import {
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
} from "./description-list.js";
import { Textarea } from "./textarea.js";

export type CertificateFieldPart = "certificate" | "key";

/** The PEM texts. */
export interface CertificateFieldValue {
  certificate?: string | undefined;
  key?: string | undefined;
}

/** What comes with a change: the facts of the certificate, when its text could be read. */
export interface CertificateFieldDetails {
  info: CertificateInfo | undefined;
}

export interface CertificateFieldLabels {
  /** Default "Certificate". */
  certificate: string;
  /** Default "Private key". */
  key: string;
  /** Default "Choose a file". */
  choose: string;
  /** Takes away what the server has for a new one. Default "Replace". */
  replace: string;
  /** Default "Replace certificate". */
  replaceCertificate: string;
  /** Default "Replace private key". */
  replaceKey: string;
  /** Default "Keep the current one". */
  keep: string;
  /** Default "Private key added. It isn't shown again." */
  keyAdded: string;
  /** Default "It is locked with a password." */
  keyLocked: string;
  /** The terms of the facts. Default "For". */
  subject: string;
  /** Default "Issued by". */
  issuer: string;
  /** Default "Names". */
  names: string;
  /** Default "Valid from". */
  from: string;
  /** Default "Valid until". */
  to: string;
  /** Default "Serial number". */
  serial: string;
  /** Default "Fingerprint". */
  fingerprint: string;
  /** For a fact that the certificate doesn't have. Default "Unknown". */
  unknown: string;
  /** Default "Copy serial number". */
  copy: (term: string) => string;
  /** Default "Copied". */
  copied: string;
  /** Default "Not copied". */
  notCopied: string;
  /** Said once when facts come. */
  said: (subject: string, issuer: string, until: string) => string;
  /** Default "2 certificates. The first one counts." */
  chain: (count: number, text: string) => string;
  /** Default "Ends in 12 days". */
  endsIn: (days: number, text: string) => string;
  /** Default "Ended on January 1, 2026". */
  ended: (date: string) => string;
  /** Default "Not valid before January 1, 2026". */
  early: (date: string) => string;
  /** Default "It doesn't cover shop.example.com". */
  uncovered: (name: ReactNode) => ReactNode;
  /** Default "The key fits the certificate". */
  fits: string;
  /** Default "The key doesn't fit the certificate". */
  differs: string;
  /** Default "Not checked whether the key fits". */
  unchecked: string;
  /** Default "This isn't a certificate in PEM form". */
  notCertificate: string;
  /** Default "This is a key, not a certificate". */
  keyInstead: string;
  /** Default "This certificate can't be read". */
  broken: string;
  /** Default "This isn't a private key in PEM form". */
  notKey: string;
  /** Default "This is a certificate, not a key". */
  certificateInstead: string;
  /** Default "This file couldn't be read". */
  unreadable: string;
}

export interface CertificateFieldOwnProps {
  /** The PEM texts, when you keep them yourself. */
  value?: CertificateFieldValue | undefined;
  /** The texts at the start. Default: none. */
  defaultValue?: CertificateFieldValue | undefined;
  /** Runs when a text is pasted, typed, read from a file or taken away. Default: none. */
  onValueChange?:
    | ((value: CertificateFieldValue, details: CertificateFieldDetails) => void)
    | undefined;
  /** Which fields it asks for. Default `["certificate"]`. */
  parts?: readonly CertificateFieldPart[] | undefined;
  /** A name the certificate has to cover, such as `"app.example.com"`. Default: none. */
  expectedName?: string | undefined;
  /** How many days before the end it says that the end is near. Default `30`. */
  warnDays?: number | undefined;
  /** What the server has: only its facts show, with "Replace". Default: none. */
  stored?: CertificateInfo | undefined;
  /** The name in a form. With both parts, `name.certificate` and `name.key`. Default: none. */
  name?: string | undefined;
  /** The space and the text. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** A form doesn't send without a text in each part. Default `false`. */
  required?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** Shows, and changes nothing. Default `false`. */
  readOnly?: boolean | undefined;
  /** The language of the dates. Default: the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time zone of the dates. Default: the reader's. */
  timeZone?: TimeZoneId | undefined;
  /** What time it is. Default: the reader's clock. */
  now?: InstantLike | undefined;
  /** The words, for another language. Default: English. */
  labels?: Partial<CertificateFieldLabels> | undefined;
}

export type CertificateFieldProps = CertificateFieldOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof CertificateFieldOwnProps>;

const defaultLabels: CertificateFieldLabels = {
  certificate: "Certificate",
  key: "Private key",
  choose: "Choose a file",
  replace: "Replace",
  replaceCertificate: "Replace certificate",
  replaceKey: "Replace private key",
  keep: "Keep the current one",
  keyAdded: "Private key added. It isn't shown again.",
  keyLocked: "It is locked with a password.",
  subject: "For",
  issuer: "Issued by",
  names: "Names",
  from: "Valid from",
  to: "Valid until",
  serial: "Serial number",
  fingerprint: "Fingerprint",
  unknown: "Unknown",
  copy: (term) => `Copy ${term.toLowerCase()}`,
  copied: "Copied",
  notCopied: "Not copied",
  said: (subject, issuer, until) =>
    `Certificate for ${subject} from ${issuer}, valid until ${until}`,
  chain: (_, text) => `${text} certificates. The first one counts.`,
  endsIn: (days, text) => `Ends in ${text} ${days === 1 ? "day" : "days"}`,
  ended: (date) => `Ended on ${date}`,
  early: (date) => `Not valid before ${date}`,
  uncovered: (name) => <>It doesn't cover {name}</>,
  fits: "The key fits the certificate",
  differs: "The key doesn't fit the certificate",
  unchecked: "Not checked whether the key fits",
  notCertificate: "This isn't a certificate in PEM form",
  keyInstead: "This is a key, not a certificate",
  broken: "This certificate can't be read",
  notKey: "This isn't a private key in PEM form",
  certificateInstead: "This is a certificate, not a key",
  unreadable: "This file couldn't be read",
};

/** A private key, from its first line to its last, or to the end of the text when that is missing. */
const KEYS =
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----[^\S\n]*\n?|$)/g;
const BEGINS = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;
const WHOLE = /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*-----END [A-Z ]*PRIVATE KEY-----/;

const DAY = 86_400_000;

/** Whether one of the names holds for the host: `*.` stands for one label. */
function covers(names: readonly string[], host: string): boolean {
  const wanted = host.toLowerCase();
  return names.some((entry) => {
    const name = entry.toLowerCase();
    return (
      name === wanted ||
      (name.startsWith("*.") && wanted.slice(wanted.indexOf(".")) === name.slice(1))
    );
  });
}

type Reader = typeof import("../../lib/certificate-field-read.js");

/** The reader of certificates, which comes after the page. */
function useReader(): Reader | undefined {
  const [reader, setReader] = useState<Reader>();
  useEffect(() => {
    let gone = false;
    import("../../lib/certificate-field-read.js").then((module) => gone || setReader(module));
    return () => {
      gone = true;
    };
  }, []);
  return reader;
}

/** A field of the form that holds the text and writes it nowhere into the page. */
function Sent({ name, value, disabled }: { name: string; value: string; disabled: boolean }) {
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
      data-slot="certificate-field-sent"
    />
  );
}

const noteClasses = "flex items-start gap-1.5 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0";

/** One line that says how something stands, with a sign beside the words. */
function Note({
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
      <span data-slot="certificate-field-words" className="min-w-0 break-words">
        {children}
      </span>
    </p>
  );
}

/** A field for one text, with a button for a file and a place to drop one. */
function Entry({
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
  part: CertificateFieldPart;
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
  // The browser keeps a form from being sent while the text is wrong.
  useEffect(() => field.current?.setCustomValidity(problem ?? ""), [problem]);
  return (
    <div
      ref={zone}
      data-slot="certificate-field-entry"
      data-over={over ? "" : undefined}
      className="grid gap-2 rounded-lg data-over:outline-2 data-over:outline-ring data-over:outline-dashed"
    >
      <label data-slot="certificate-field-label" htmlFor={id} className="font-medium">
        {label}
      </label>
      {/* In a Field, Base UI would give both texts the Field's one label and id. */}
      <BaseField.Root data-slot="certificate-field-box" className="grid">
        <Textarea
          ref={field}
          id={id}
          value={text}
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
          aria-describedby={id}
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

const sizeClasses = { sm: "gap-3 text-xs", md: "gap-4 text-sm", lg: "gap-5 text-base" };

/**
 * Takes a certificate and its key by paste or file, and says whose it is, until when it holds and
 * whether both fit. It checks no chain of trust and sends nothing anywhere.
 */
export const CertificateField = forwardRef<HTMLDivElement, CertificateFieldProps>(
  function CertificateField(
    {
      value: valueProp,
      defaultValue,
      onValueChange,
      parts = ["certificate"],
      expectedName,
      warnDays = 30,
      stored,
      name,
      size = "md",
      required = false,
      disabled = false,
      readOnly = false,
      locale: localeProp,
      timeZone: timeZoneProp,
      now: nowProp,
      labels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...defaultLabels, ...labels };
    const { locale, timeZone, now } = useDateSettings({
      locale: localeProp,
      timeZone: timeZoneProp,
      now: nowProp,
    });
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const reader = useReader();
    const hydrated = useHydrated();
    const { announce, region } = useAnnounce({ delay: 100 });
    const [own, setOwn] = useState<CertificateFieldValue>(defaultValue ?? {});
    const value = valueProp ?? own;
    const [replacing, setReplacing] = useState(false);
    /** The parts that have been left, so that their problem may show. */
    const [left, setLeft] = useState<Partial<Record<CertificateFieldPart, boolean>>>({});
    /** What was wrong with the last text or file, and isn't in the value. */
    const [refused, setRefused] = useState<Partial<Record<CertificateFieldPart, string>>>({});
    const [, setResets] = useState(0);
    const turns = useRef({ certificate: 0, key: 0 });
    const wanted = useRef<CertificateFieldPart>("certificate");
    const alive = useRef(true);
    useEffect(() => {
      alive.current = true;
      return () => {
        alive.current = false;
      };
    }, []);

    const day = (instant: InstantLike) =>
      new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone }).format(epochOf(instant));
    const number = (count: number) => new Intl.NumberFormat(locale).format(count);

    /** The facts in a text, once the reader is there and the text holds a certificate. */
    const factsOf = (pem: string) => {
      const read = pem ? reader?.readCertificate(pem) : undefined;
      return read && !("error" in read) ? read : undefined;
    };

    const set = useStableCallback((part: CertificateFieldPart, given: string) => {
      turns.current[part] += 1;
      let text = given;
      const next: CertificateFieldValue = { ...value };
      let problem: string | undefined;
      // A key in the field of the certificate would show, and go wherever the certificate goes.
      if (part === "certificate" && BEGINS.test(text)) {
        const keys = text.match(KEYS)?.join("") ?? "";
        text = text.replace(KEYS, "");
        if (!text.trim()) text = "";
        if (parts.includes("key") && WHOLE.test(keys)) next.key = keys;
        else if (!text) problem = words.keyInstead;
      }
      next[part] = text;
      setRefused((last) => ({ ...last, [part]: problem }));
      setLeft((last) => ({ ...last, [part]: false }));
      setOwn(next);
      const info = factsOf(next.certificate ?? "");
      onValueChange?.(next, { info });
      if (part === "certificate" && info) {
        announce(
          words.said(info.subject || words.unknown, info.issuer || words.unknown, day(info.to)),
        );
      }
    });

    /** A file that has been read: only if nothing else has come meanwhile. */
    const arrive = useStableCallback(
      (part: CertificateFieldPart, turn: number, before: string, text: string) => {
        const late = turn !== turns.current[part] || (value[part] ?? "") !== before;
        if (!alive.current || late || disabled || readOnly) return;
        set(part, text);
      },
    );
    const take = (part: CertificateFieldPart, file: File) => {
      turns.current[part] += 1;
      const turn = turns.current[part];
      const before = value[part] ?? "";
      file.text().then(
        (text) => arrive(part, turn, before, text),
        () => {
          if (turn === turns.current[part]) {
            setRefused((last) => ({ ...last, [part]: words.unreadable }));
          }
        },
      );
    };

    const reset = useStableCallback(() => {
      turns.current = { certificate: turns.current.certificate + 1, key: turns.current.key + 1 };
      setOwn({ ...defaultValue });
      setRefused({});
      // The form has emptied the fields that are sent: draw again, so that they are filled.
      setResets((count) => count + 1);
    });
    useEffect(() => {
      const form = root.current?.closest("form");
      form?.addEventListener("reset", reset);
      return () => form?.removeEventListener("reset", reset);
    }, [reset]);

    const certificate = (value.certificate ?? "").replace(KEYS, "");
    const key = value.key ?? "";
    const keyAdded = WHOLE.test(key);
    const read = certificate ? reader?.readCertificate(certificate) : undefined;
    const info = read && !("error" in read) ? read : undefined;
    const shownStored = stored && !replacing ? stored : undefined;
    const facts = shownStored ?? info;

    useFocusHandover(
      root,
      `${Boolean(shownStored)} ${Boolean(stored)} ${Boolean(info)} ${keyAdded} ${readOnly} ${parts.join()}`,
      () =>
        root.current?.querySelector<HTMLElement>(
          `[data-part="${wanted.current}"] textarea, [data-part="${wanted.current}"] button`,
        ) ??
        root.current?.querySelector<HTMLElement>(
          "textarea:not([hidden]), [data-slot=certificate-field-replace]",
        ) ??
        root.current,
    );

    const problemOf = (part: CertificateFieldPart): string | undefined => {
      const given = refused[part];
      if (given) return given;
      const text = part === "key" ? key : certificate;
      // While a text is being typed nothing is said: once it ends, or the field is left.
      if (!text || !(left[part] || text.includes("-----END"))) return undefined;
      if (part === "key") {
        if (keyAdded) return undefined;
        return text.includes("CERTIFICATE-----") ? words.certificateInstead : words.notKey;
      }
      if (!read || !("error" in read)) return undefined;
      return {
        "not-pem": words.notCertificate,
        "key-instead": words.keyInstead,
        broken: words.broken,
      }[read.error];
    };

    const factsList = (shown: CertificateInfo) => {
      const rows: [string, ReactNode, string?][] = [
        [words.subject, shown.subject],
        [words.issuer, shown.issuer],
        [words.names, shown.names.join("\n")],
        [words.from, day(shown.from)],
        [words.to, day(shown.to)],
        [words.serial, shown.serial, shown.serial],
      ];
      if (shown.fingerprint) {
        rows.push([words.fingerprint, shown.fingerprint, shown.fingerprint]);
      }
      return (
        <DescriptionList data-slot="certificate-field-facts" layout="stacked" size="sm">
          {rows.map(([term, text, copy]) => (
            <DescriptionItem key={term}>
              <DescriptionTerm>{term}</DescriptionTerm>
              <DescriptionValue>
                <bdi
                  data-slot="certificate-field-fact"
                  className={cn("whitespace-pre-line break-all", copy && "font-mono")}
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
    };

    const time =
      nowProp !== undefined || now !== undefined ? now : hydrated ? Date.now() : undefined;
    let state: string | undefined;
    if (facts && time !== undefined) {
      const at = epochOf(time);
      const days = Math.ceil((epochOf(facts.to) - at) / DAY);
      if (at > epochOf(facts.to)) state = words.ended(day(facts.to));
      else if (at < epochOf(facts.from)) state = words.early(day(facts.from));
      else if (days <= warnDays) state = words.endsIn(days, number(days));
    }
    const chain = shownStored ? 0 : (reader?.countCertificates(certificate) ?? 0);
    const fit =
      !shownStored && info && parts.includes("key") && keyAdded
        ? reader?.matchKey(certificate, key)
        : undefined;

    const replaceButton = (part: CertificateFieldPart, label: string) =>
      !readOnly && (
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          data-slot="certificate-field-replace"
          className="justify-self-start"
          aria-label={label}
          onClick={() => {
            wanted.current = part;
            set(part, "");
          }}
        >
          {words.replace}
        </Button>
      );

    return (
      <div
        ref={ref}
        data-slot="certificate-field"
        data-size={size}
        data-stored={shownStored ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        tabIndex={-1}
        className={cn("grid min-w-0 focus-visible:outline-hidden", sizeClasses[size], className)}
        {...props}
      >
        {shownStored ? (
          <>
            {factsList(shownStored)}
            {!readOnly && (
              <Button
                variant="outline"
                size="sm"
                disabled={disabled}
                data-slot="certificate-field-replace"
                className="justify-self-start"
                onClick={() => {
                  wanted.current = "certificate";
                  setReplacing(true);
                }}
              >
                {words.replace}
              </Button>
            )}
          </>
        ) : (
          parts.map((part) => {
            const done = part === "key" ? keyAdded : Boolean(info);
            const label = words[part];
            return (
              <div
                key={part}
                data-slot="certificate-field-part"
                data-part={part}
                data-filled={done ? "" : undefined}
                className="grid min-w-0 gap-2"
              >
                {done ? (
                  <>
                    <span data-slot="certificate-field-label" className="font-medium">
                      {label}
                    </span>
                    {part === "certificate" && info ? (
                      factsList(info)
                    ) : (
                      <Note slot="key-added" good>
                        {words.keyAdded}
                        {/ENCRYPTED/.test(key) && ` ${words.keyLocked}`}
                      </Note>
                    )}
                    {replaceButton(
                      part,
                      part === "key" ? words.replaceKey : words.replaceCertificate,
                    )}
                  </>
                ) : (
                  <Entry
                    part={part}
                    text={part === "key" ? key : certificate}
                    label={label}
                    problem={problemOf(part)}
                    size={size}
                    required={required}
                    disabled={disabled}
                    readOnly={readOnly}
                    choose={words.choose}
                    onText={(text) => set(part, text)}
                    onFile={(file) => take(part, file)}
                    onLeave={() => setLeft((last) => ({ ...last, [part]: true }))}
                  />
                )}
                {name !== undefined && (
                  <Sent
                    name={parts.length > 1 ? `${name}.${part}` : name}
                    value={part === "key" ? key : certificate}
                    disabled={disabled}
                  />
                )}
              </div>
            );
          })
        )}
        {chain > 1 && (
          <Note slot="chain" good="unknown">
            {words.chain(chain, number(chain))}
          </Note>
        )}
        {state && (
          <Note slot="state" good={false}>
            {state}
          </Note>
        )}
        {facts && expectedName && !covers(facts.names, expectedName) && (
          <Note slot="name" good={false}>
            {words.uncovered(<bdi>{expectedName}</bdi>)}
          </Note>
        )}
        {fit && (
          <Note slot="fit" good={fit === "unknown" ? "unknown" : fit === "fits"}>
            {words[fit === "unknown" ? "unchecked" : fit]}
          </Note>
        )}
        {stored && replacing && !readOnly && (
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled}
            data-slot="certificate-field-keep"
            className="justify-self-start"
            onClick={() => {
              wanted.current = "certificate";
              setReplacing(false);
            }}
          >
            {words.keep}
          </Button>
        )}
        {region}
      </div>
    );
  },
);
