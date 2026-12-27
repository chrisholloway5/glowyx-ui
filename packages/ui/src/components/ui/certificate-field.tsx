"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { Entry, Facts, Note, Sent } from "../../lib/certificate-field-parts.js";
import type { CertificateInfo } from "../../lib/certificate-field-read.js";
import {
  type CertificateFieldFault,
  covers,
  DAY,
  defaultLabels,
  faultOf,
  hasKey,
  momentOf,
  plainSerial,
  withoutKeys,
} from "../../lib/certificate-field-words.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";
import { Button } from "./button.js";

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
  /** The whole days that are left. Default "Ends in 12 days", and "Ends in less than a day" for 0. */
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
  /** Default "A private key stood in the text. It was left out." */
  keyLeft: string;
  /** Default "This certificate can't be read". */
  broken: string;
  /** Default "This isn't a private key in PEM form". */
  notKey: string;
  /** Default "This is a certificate, not a key". */
  certificateInstead: string;
  /** Default "This file couldn't be read". */
  unreadable: string;
  /** When the reader of certificates didn't load. Default "It can't be read here right now, and is taken as it is". */
  noReader: string;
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
  /** The time on the server, so that its HTML says already whether it ends. Default: none. */
  now?: InstantLike | undefined;
  /** The words, for another language. Default: English. */
  labels?: Partial<CertificateFieldLabels> | undefined;
}

export type CertificateFieldProps = CertificateFieldOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof CertificateFieldOwnProps>;

type Reader = typeof import("../../lib/certificate-field-read.js");

/** The reader of certificates, which comes after the page. `null` when it didn't come, as without a network. */
function useReader(): [reader: Reader | null | undefined, load: () => void] {
  const [reader, setReader] = useState<Reader | null>();
  const load = useCallback(() => {
    import("../../lib/certificate-field-read.js").then(setReader, () => setReader(null));
  }, []);
  useEffect(load, [load]);
  return [reader, load];
}

/** No certificate and no key is as long as this. A longer file isn't even read. */
const LARGEST = 1_000_000;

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
    const time = useNow({ now });
    const root = useRef<HTMLDivElement>(null);
    const { key: resets, ref } = useFormReset(useMergedRefs(root, forwardedRef));
    const [reader, load] = useReader();
    const { announce, region } = useAnnounce({ delay: 100 });
    const [own, setOwn] = useState<CertificateFieldValue>(defaultValue ?? {});
    const value = valueProp ?? own;
    const [replacing, setReplacing] = useState(false);
    /** The parts that have been left, so that their problem may show. */
    const [left, setLeft] = useState<Partial<Record<CertificateFieldPart, boolean>>>({});
    /** What was wrong with the last text or file, and isn't in the value. */
    const [refused, setRefused] = useState<
      Partial<Record<CertificateFieldPart, CertificateFieldFault | undefined>>
    >({});
    /** What somebody typed into the field of the key. No other text of it is ever written there. */
    const [typedKey, setTypedKey] = useState("");
    const turns = useRef({ certificate: 0, key: 0 });
    const wanted = useRef<CertificateFieldPart>("certificate");
    /** Whether somebody has entered something: what was there from the start isn't said. */
    const touched = useRef(false);
    /** A text that the app got without its facts, because the reader wasn't there yet. */
    const untold = useRef(false);
    const alive = useRef(true);
    useEffect(() => {
      alive.current = true;
      return () => {
        alive.current = false;
      };
    }, []);
    /** The newest value, also before it is drawn: two files may arrive in one moment. */
    const latest = useRef(value);
    useIsomorphicLayoutEffect(() => {
      latest.current = value;
    });

    const day = (instant: InstantLike) => {
      const at = momentOf(instant);
      return Number.isNaN(at)
        ? words.unknown
        : new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone }).format(at);
    };
    const number = (count: number) => new Intl.NumberFormat(locale).format(count);

    /** The facts in a text, once the reader is there and the text holds a certificate. */
    const factsOf = (pem: string | undefined) => {
      const read = pem ? reader?.readCertificate(pem) : undefined;
      return read && !("error" in read) ? read : undefined;
    };

    const change = (next: CertificateFieldValue) => {
      latest.current = next;
      setOwn(next);
      onValueChange?.(next, { info: factsOf(next.certificate) });
    };
    /** Takes away all that was entered, and what is still on its way. */
    const forget = () => {
      turns.current = { certificate: turns.current.certificate + 1, key: turns.current.key + 1 };
      setTypedKey("");
      setRefused({});
      if (value.certificate || value.key) change({});
    };

    const set = useStableCallback((part: CertificateFieldPart, given: string) => {
      touched.current = true;
      turns.current[part] += 1;
      wanted.current = part;
      const next: CertificateFieldValue = { ...latest.current, [part]: given };
      let fault: CertificateFieldFault | undefined;
      if (part === "key") setTypedKey(hasKey(given) ? "" : given);
      else {
        // A key in the field of the certificate would show, and go wherever the certificate goes.
        const { rest, keys } = withoutKeys(given);
        next.certificate = rest;
        if (keys && parts.includes("key") && hasKey(keys)) next.key = keys;
        else if (keys) fault = rest ? "keyLeft" : "keyInstead";
      }
      setRefused((last) => ({ ...last, [part]: fault }));
      setLeft((last) => ({ ...last, [part]: false }));
      if (!reader) {
        untold.current = true;
        load();
      }
      change(next);
    });
    const tellFacts = useStableCallback(() => {
      const info = untold.current && factsOf(latest.current.certificate);
      untold.current = false;
      if (info) onValueChange?.(latest.current, { info });
    });
    useEffect(() => {
      if (reader) tellFacts();
    }, [reader, tellFacts]);

    /** A file that has been read: only if nothing else has come meanwhile. */
    const arrive = useStableCallback(
      (part: CertificateFieldPart, turn: number, before: string, text: string | null) => {
        const late = turn !== turns.current[part] || (latest.current[part] ?? "") !== before;
        if (!alive.current || late || disabled || readOnly) return;
        const fault = text === null ? "unreadable" : faultOf(part, text);
        if (fault) setRefused((last) => ({ ...last, [part]: fault }));
        else set(part, text as string);
      },
    );
    const take = (part: CertificateFieldPart, file: File) => {
      touched.current = true;
      turns.current[part] += 1;
      const turn = turns.current[part];
      const before = value[part] ?? "";
      if (file.size > LARGEST) arrive(part, turn, before, "");
      else {
        file.text().then(
          (text) => arrive(part, turn, before, text),
          () => arrive(part, turn, before, null),
        );
      }
    };

    const [seen, setSeen] = useState(resets);
    if (seen !== resets) {
      setSeen(resets);
      setOwn({ ...defaultValue });
      setTypedKey("");
      setRefused({});
      setReplacing(false);
    }
    useEffect(() => {
      // A file that was chosen before the reset belongs to what has gone.
      if (resets) turns.current = { certificate: -resets, key: -resets };
    }, [resets]);

    const certificate = withoutKeys(value.certificate ?? "").rest;
    const key = value.key ?? "";
    const keyAdded = hasKey(key);
    const read = certificate ? reader?.readCertificate(certificate) : undefined;
    const info = read && !("error" in read) ? read : undefined;

    // Once the server has what was entered here, its facts show, and the texts are forgotten. Facts of
    // another certificate, from a colleague or late, take nothing away from somebody at work.
    const serial = plainSerial(stored?.serial);
    const [knownSerial, setKnownSerial] = useState(serial);
    if (knownSerial !== serial) {
      setKnownSerial(serial);
      const saved = info !== undefined && plainSerial(info.serial) === serial;
      setReplacing(Boolean(stored && !saved && (replacing || value.certificate || value.key)));
      if (saved) {
        setOwn({});
        setTypedKey("");
      }
    }
    const shownStored = stored && !replacing ? stored : undefined;
    const facts = shownStored ?? info;

    useFocusHandover(
      root,
      `${Boolean(shownStored)} ${Boolean(stored)} ${Boolean(info)} ${keyAdded} ${readOnly} ${parts.join()}`,
      () =>
        root.current?.querySelector<HTMLElement>(
          `[data-part="${wanted.current}"] :is(textarea, [data-slot=certificate-field-label][tabindex])`,
        ) ??
        root.current?.querySelector<HTMLElement>(
          "textarea:not([hidden]), [data-slot=certificate-field-replace]",
        ) ??
        root.current,
    );

    const problemOf = (part: CertificateFieldPart): string | undefined => {
      const given = refused[part];
      if (given) return words[given];
      const text = part === "key" ? key : certificate;
      // While a text is being typed nothing is said: once it ends, or the field is left.
      const typing = part === "certificate" || key === typedKey;
      if (!text || (typing && !left[part] && !text.includes("-----END"))) return undefined;
      const fault = part === "key" && faultOf("key", key);
      if (fault) return words[fault];
      if (!read || !("error" in read)) return undefined;
      return {
        "not-pem": words.notCertificate,
        "key-instead": words.keyInstead,
        broken: words.broken,
      }[read.error];
    };

    let state: string | undefined;
    if (facts && time !== null) {
      // A day that can't be read is NaN, and calls nothing ended, early or near.
      const rest = momentOf(facts.to) - time;
      const days = Math.floor(rest / DAY);
      if (rest < 0) state = words.ended(day(facts.to));
      else if (time < momentOf(facts.from)) state = words.early(day(facts.from));
      else if (rest <= warnDays * DAY) state = words.endsIn(days, number(days));
    }
    const chain = shownStored ? 0 : (reader?.countCertificates(certificate) ?? 0);
    const fit =
      !shownStored && info && parts.includes("key") && keyAdded
        ? reader?.matchKey(certificate, key)
        : undefined;

    const said =
      !shownStored && info
        ? words.said(info.subject || words.unknown, info.issuer || words.unknown, day(info.to))
        : "";
    const told = useRef<readonly string[]>([]);
    // Every line with a sign is said once when it comes, together with the facts.
    useEffect(() => {
      const lines = root.current?.querySelectorAll("[data-slot=certificate-field-words]") ?? [];
      const all = [said, ...Array.from(lines, (line) => line.textContent ?? "")];
      const news = all.filter((text) => text && !told.current.includes(text));
      told.current = all;
      if (touched.current && news.length) announce(news.join(". ").replaceAll("..", "."));
    });

    const replaceButton = (part: CertificateFieldPart, label: string) =>
      !readOnly && (
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          data-slot="certificate-field-replace"
          className="justify-self-start"
          aria-label={label}
          onClick={() => set(part, "")}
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
            <Facts info={shownStored} words={words} day={day} />
            {!readOnly && (
              <Button
                variant="outline"
                size="sm"
                disabled={disabled}
                data-slot="certificate-field-replace"
                className="justify-self-start"
                onClick={() => {
                  wanted.current = "certificate";
                  forget();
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
                    <span
                      data-slot="certificate-field-label"
                      tabIndex={-1}
                      className="justify-self-start rounded-sm font-medium focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                    >
                      {label}
                    </span>
                    {part === "certificate" && info ? (
                      <Facts info={info} words={words} day={day} />
                    ) : (
                      <Note slot="key-added" good>
                        {words.keyAdded}
                        {/ENCRYPTED/.test(key) && ` ${words.keyLocked}`}
                      </Note>
                    )}
                    {part === "certificate" && refused.certificate && (
                      <Note slot="left-out" good="unknown">
                        {words[refused.certificate]}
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
                    text={part === "key" ? (key === typedKey ? key : "") : certificate}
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
        {reader === null && certificate.includes("-----END") && (
          <Note slot="no-reader" good="unknown">
            {words.noReader}
          </Note>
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
              forget();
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
