"use client";

import { SendIcon, SquareIcon, TriangleAlertIcon } from "lucide-react";
import {
  type FocusEvent,
  type FormEvent,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  hasNoBody,
  hideSecrets,
  isSecretName,
  isSecretPair,
  joinAddress,
  pathInAddress,
  type ReadyRequest,
  type RequestAuth,
  type RequestBody,
  type RequestPair,
  type RequestValue,
  type RequestVariables,
  readyRequest,
  requestToText,
  secretsInAddress,
  secretsOf,
  splitAddress,
  unknownVariables,
} from "../../lib/request-text.js";
import { Alert, AlertDescription } from "./alert.js";
import { Button } from "./button.js";
import { CodeField, jsonRules } from "./code-field.js";
import { CopyButton } from "./copy-button.js";
import { Field, FieldLabel } from "./field.js";
import { Input } from "./input.js";
import { KeyValueEditor, type KeyValuePair } from "./key-value-editor.js";
import { NativeSelect } from "./native-select.js";
import { PasswordField } from "./password-field.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.js";

type Tab = "query" | "auth" | "headers" | "body";
type BodyKind = RequestBody["kind"];
type CopyKind = "curl" | "fetch";

/** The words of a RequestBuilder. */
export interface RequestBuilderLabels {
  /** Names the list of methods. Default "Method". */
  method: string;
  /** Names the field for the address. Default "Address". */
  address: string;
  /** In that field while it is empty. Default "https://api.example.com/v1/orders". */
  addressHint: string;
  /** Said at an empty address that somebody wants to send. Default "Enter an address". */
  noAddress: string;
  /** Default "Send". */
  send: string;
  /** The button while an answer is on its way. Default "Stop". */
  stop: string;
  /** The whole name of the button. Default "Send GET /v1/orders". */
  sendTo: (send: string, method: string, path: string) => string;
  /** Default "Parameters". */
  query: string;
  /** Default "Authorization". */
  auth: string;
  /** Default "Headers". */
  headers: string;
  /** Default "Body". */
  body: string;
  /** Beside a tab that holds something, for screen readers. Default "in use". */
  inUse: string;
  /** Default "Kind". */
  kind: string;
  /** The kinds of authorization. Default "None", "Bearer token", "Name and password", "Key in a header". */
  authKinds: Record<RequestAuth["type"], string>;
  /** The kinds of body. Default "None", "JSON", "Form", "Text", "File". */
  bodyKinds: Record<BodyKind | "none", string>;
  /** Default "Token". */
  token: string;
  /** Default "Name". */
  username: string;
  /** Default "Password". */
  password: string;
  /** Default "Header". */
  keyName: string;
  /** Default "Key". */
  keyValue: string;
  /** The button that shows a secret. Default "Show token". */
  show: (name: string) => string;
  /** Default "Hide token". */
  hide: (name: string) => string;
  /** Said once it can be read. Default "Token is shown". */
  shown: (name: string) => string;
  /** Default "Token is hidden". */
  hidden: (name: string) => string;
  /** Below the tab for authorization when a header says it too. */
  ownHeader: (name: string) => string;
  /** With a body that the method can't have. */
  noBody: (method: string) => string;
  /** The place of a fault in JSON is wrong by itself; this stands beside it. */
  file: string;
  /** Default "Remove the file". */
  removeFile: string;
  /** Variables without a value. */
  unknown: (names: readonly string[]) => string;
  /** Before the address with its variables filled in. Default "Goes to". */
  goesTo: string;
  /** With a secret in the address. */
  exposed: (names: readonly string[]) => string;
  /** The buttons that copy. Default "Copy as cURL" and "Copy as fetch". */
  copyAs: Record<CopyKind, string>;
  /** After a copy that left secrets out. */
  leftOut: (names: readonly string[]) => string;
  /** The button beside that. Default "Copy with secrets". */
  copySecrets: string;
  /** After a copy with a body of plain text, or of JSON that is wrong: not all secrets are found in it. */
  checkBody: string;
  /** When `onSend` fails. Default "No answer came." */
  failed: string;
}

const list = (names: readonly string[]) =>
  names.length < 2 ? names.join() : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);

const english: RequestBuilderLabels = {
  method: "Method",
  address: "Address",
  addressHint: "https://api.example.com/v1/orders",
  noAddress: "Enter an address",
  send: "Send",
  stop: "Stop",
  sendTo: (send, method, path) => `${send} ${method} ${path}`,
  query: "Parameters",
  auth: "Authorization",
  headers: "Headers",
  body: "Body",
  inUse: "in use",
  kind: "Kind",
  authKinds: {
    none: "None",
    bearer: "Bearer token",
    basic: "Name and password",
    key: "Key in a header",
  },
  bodyKinds: { none: "None", json: "JSON", form: "Form", text: "Text", file: "File" },
  token: "Token",
  username: "Name",
  password: "Password",
  keyName: "Header",
  keyValue: "Key",
  show: (name) => `Show ${lower(name)}`,
  hide: (name) => `Hide ${lower(name)}`,
  shown: (name) => `${name} is shown`,
  hidden: (name) => `${name} is hidden`,
  ownHeader: (name) => `${name} is among the headers as well. That one is sent.`,
  noBody: (method) => `A ${method} request has no body, so this one isn't sent.`,
  file: "File",
  removeFile: "Remove the file",
  unknown: (names) => `${list(names)} ${names.length === 1 ? "has" : "have"} no value.`,
  goesTo: "Goes to",
  exposed: (names) =>
    `${list(names)} ${names.length === 1 ? "stands" : "stand"} in the address, which servers and browsers write down. A header is safer.`,
  copyAs: { curl: "Copy as cURL", fetch: "Copy as fetch" },
  leftOut: (names) => `Copied without ${list(names)}.`,
  copySecrets: "Copy with secrets",
  checkBody: "Look through the body before you share it: secrets in plain text aren't all found.",
  failed: "No answer came.",
};

export interface RequestBuilderOwnProps {
  /** The request, when you keep it yourself. */
  value?: RequestValue | undefined;
  /** What it starts with. Default: an empty GET. */
  defaultValue?: RequestValue | undefined;
  /** Called at each change with the whole request. Secrets are in it: don't put it into an address. */
  onValueChange?: ((value: RequestValue) => void) | undefined;
  /**
   * Sends it. The request is ready for `fetch`, with its variables filled in. Return the promise, so that
   * Stop can abort the signal and a failure is shown.
   */
  onSend?:
    | ((request: ReadyRequest, details: { signal: AbortSignal; value: RequestValue }) => unknown)
    | undefined;
  /** Called when somebody presses Stop. The signal is aborted by itself. */
  onStop?: (() => void) | undefined;
  /** The methods to choose from. */
  methods?: readonly string[] | undefined;
  /** What `{{name}}` stands for in any field. One with `secret` is never shown or copied. */
  variables?: RequestVariables | undefined;
  /** Which tabs there are, in their order. Default all four. */
  tabs?: readonly Tab[] | undefined;
  /** The kinds of body to choose from. Default all four. */
  bodyKinds?: readonly BodyKind[] | undefined;
  /** What the request can be copied as. Default both. */
  copyAs?: readonly CopyKind[] | undefined;
  /** Whether an answer is on its way, when `onSend` returns no promise. */
  pending?: boolean | undefined;
  /** What went wrong, in a sentence. Default: that no answer came, when `onSend` fails. */
  error?: ReactNode | undefined;
  /** The height of the fields: `sm` is 32px and `md` 40px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<RequestBuilderLabels> | undefined;
}

export type RequestBuilderProps = RequestBuilderOwnProps &
  Omit<PartProps<"form">, keyof RequestBuilderOwnProps | "children" | "onSubmit">;

const startValue: RequestValue = { method: "GET", url: "" };
const allMethods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];
const allTabs: readonly Tab[] = ["query", "auth", "headers", "body"];
const allBodies: readonly BodyKind[] = ["json", "form", "text", "file"];
const allCopies: readonly CopyKind[] = ["curl", "fetch"];
const none: readonly RequestPair[] = [];
const noVariables: RequestVariables = {};

const commonHeaders = [
  "Accept",
  "Accept-Language",
  "Authorization",
  "Cache-Control",
  "Content-Type",
  "Cookie",
  "Idempotency-Key",
  "If-Match",
  "If-None-Match",
  "Origin",
  "User-Agent",
  "X-Api-Key",
  "X-Request-Id",
];

const noSpelling = {
  autoCapitalize: "none",
  autoComplete: "off",
  autoCorrect: "off",
  spellCheck: false,
} as const;

/** A variable where JSON has a value counts as a number, and in a text as a part of it. */
const checkJson = (text: string) =>
  text.trim() === ""
    ? []
    : jsonRules.validate(text.replace(/\{\{[^{}\n]*\}\}/g, (name) => "1".repeat(name.length)));

const isUsed = ({ key, value, off }: RequestPair) => !off && (key.trim() !== "" || value !== "");
const countOf = (pairs: readonly RequestPair[]) => pairs.filter(isUsed).length;

/** Puts the parameters of a typed address into the rows. Those that are switched off keep their places. */
function mergeRows(
  rows: readonly RequestPair[],
  pairs: readonly Omit<RequestPair, "id">[],
  newId: () => string,
): RequestPair[] {
  const left = [...pairs];
  const kept = rows.flatMap((row): RequestPair[] => {
    if (!isUsed(row)) return [row];
    const next = left.shift();
    return next ? [{ ...row, ...next }] : [];
  });
  return [...kept, ...left.map((pair) => ({ id: newId(), ...pair }))];
}

/** What a builder remembers of its request beside the request itself. */
interface Memory {
  /** What was put aside when somebody chose another kind, to be there when they come back. */
  kinds: { [Kind in string]?: RequestAuth | RequestBody };
  /** Whether a parameter is a secret, by "name=" and by "=value": rows come and go while an address is typed. */
  marks: Map<string, boolean>;
}
const noMemory = (): Memory => ({ kinds: {}, marks: new Map() });

/** A line below the address, or below what it is about. */
function Note({ children, isWarning = false }: { children: ReactNode; isWarning?: boolean }) {
  return (
    <p
      data-slot="request-builder-note"
      className="m-0 flex min-w-0 items-start gap-1.5 text-muted-foreground text-xs/5"
    >
      {isWarning && (
        <TriangleAlertIcon
          aria-hidden="true"
          data-slot="request-builder-note-icon"
          className="mt-0.75 size-3.5 shrink-0 text-warning forced-colors:text-inherit"
        />
      )}
      <span data-slot="request-builder-note-text" className="wrap-anywhere min-w-0">
        {children}
      </span>
    </p>
  );
}

/**
 * Puts an API request together and sends it: method, address, parameters, authorization, headers and
 * body. The address and the rows of parameters are one thing seen twice. Secrets are covered, stay out of
 * copied text unless somebody asks for them, and are never stored. It is a form of its own, so it can't
 * stand in another one.
 */
export const RequestBuilder = forwardRef<HTMLElement, RequestBuilderProps>(function RequestBuilder(
  {
    value: ownValue,
    defaultValue = startValue,
    onValueChange,
    onSend,
    onStop,
    methods = allMethods,
    variables = noVariables,
    tabs = allTabs,
    bodyKinds = allBodies,
    copyAs = allCopies,
    pending: ownPending,
    error,
    size = "md",
    labels,
    onKeyDown,
    onFocus,
    ...props
  },
  ref,
) {
  const words = { ...english, ...labels };
  const uid = useId();
  const [given, setGiven] = useControllableState<RequestValue>({
    value: ownValue,
    defaultValue,
    onValueChange,
  });
  const made = useRef(0);
  const newId = () => {
    made.current += 1;
    return `${uid}-${made.current}`;
  };

  // An address that was given with parameters has them in the rows, too.
  const inUrl = splitAddress(given.url);
  const url = inUrl.url;
  const query: readonly RequestPair[] =
    inUrl.pairs.length > 0
      ? [
          ...inUrl.pairs.map((pair, i) => ({ id: `${uid}-url-${i}`, ...pair })),
          ...(given.query ?? none),
        ]
      : (given.query ?? none);
  const value: RequestValue = { ...given, url, query };
  const { method, headers = none, auth = { type: "none" }, body } = value;

  const memory = useRef<Memory | null>(null);
  /** The request as it was changed here the last time. */
  const own = useRef<RequestValue | null>(null);
  /** Empty when the page has put another request here since: the token of one is no business of the next. */
  const recall = (): Memory => {
    const last = own.current;
    const isOther = last && last !== given && JSON.stringify(last) !== JSON.stringify(given);
    if (!memory.current || isOther) memory.current = noMemory();
    return memory.current;
  };
  const change = (part: Partial<RequestValue>) => {
    recall();
    own.current = { ...value, ...part };
    setGiven(own.current);
  };

  // ---- The address, as it was typed. It is written anew only when the rows say something else.

  const address = joinAddress(url, query);
  const [typed, setTyped] = useState({ text: address, meant: address });
  const shown = typed.meant === address ? typed.text : address;
  const input = useRef<HTMLInputElement>(null);
  const [isMissing, setMissing] = useState(false);
  const typeAddress = (text: string) => {
    const next = splitAddress(text);
    const { marks } = recall();
    for (const { key, value, secret } of query) {
      if (secret === undefined) continue;
      if (key) marks.set(`${key}=`, secret);
      if (value) marks.set(`=${value}`, secret);
    }
    const pairs = next.pairs.map((pair) => ({
      ...pair,
      secret: marks.get(`${pair.key}=`) ?? marks.get(`=${pair.value}`),
    }));
    const rows = mergeRows(query, pairs, newId);
    setTyped({ text, meant: joinAddress(next.url, rows) });
    setMissing(false);
    change({ url: next.url, query: rows });
  };

  // What was typed before React was there stands in the page, and React doesn't know of it.
  useIsomorphicLayoutEffect(() => {
    const early = input.current?.value;
    if (early !== undefined && early !== shown) typeAddress(early);
  }, []);

  // ---- Sending.

  const action = useAsyncAction<unknown, [ReadyRequest, RequestValue]>(
    async ({ signal }, ready, sent) => {
      try {
        await onSend?.(ready, { signal, value: sent });
      } catch (error) {
        // A browser may write the whole address into it, with the password and what a variable stands for.
        // eslint-disable-next-line -- the first error as its cause would bring them along
        throw new Error(
          error instanceof Error ? hideSecrets(error.message, sent, variables) : undefined,
        );
      }
    },
  );
  const pending = ownPending ?? action.pending;
  const send = () => {
    if (pending) return;
    if (url.trim() === "") {
      setMissing(true);
      input.current?.focus();
      return;
    }
    void action.run(readyRequest(value, variables), value);
  };
  const stop = () => {
    action.cancel();
    onStop?.();
  };
  const failure =
    error ??
    (action.error == null || pending ? null : (
      <>
        {words.failed}
        {action.error instanceof Error && action.error.message && (
          <>
            {" "}
            <span data-slot="request-builder-reason" className="font-mono text-[0.9286em]">
              {action.error.message}
            </span>
          </>
        )}
      </>
    ));

  // ---- Another kind.

  const chooseAuth = (type: RequestAuth["type"]) => {
    const { kinds } = recall();
    kinds[auth.type] = auth;
    const fresh: Record<RequestAuth["type"], RequestAuth> = {
      none: { type: "none" },
      bearer: { type: "bearer", token: "" },
      basic: { type: "basic", username: "", password: "" },
      key: { type: "key", name: "X-Api-Key", value: "" },
    };
    change({ auth: (kinds[type] as RequestAuth | undefined) ?? fresh[type] });
  };
  const chooseBody = (kind: BodyKind | "none") => {
    const { kinds } = recall();
    if (body) kinds[body.kind] = body;
    if (kind === "none") return change({ body: undefined });
    const text = body && "text" in body ? body.text : "";
    const fresh: Record<BodyKind, RequestBody> = {
      json: { kind: "json", text },
      text: { kind: "text", text },
      form: { kind: "form", pairs: [] },
      file: { kind: "file", file: null },
    };
    change({ body: (kinds[kind] as RequestBody | undefined) ?? fresh[kind] });
  };

  // ---- Copying.

  const [copied, setCopied] = useState<{ kind: CopyKind; of: string } | null>(null);
  const mark = () => JSON.stringify([value, variables]);
  /** What was copied belongs to this request only. */
  const copiedAs = copied && copied.of === mark() ? copied.kind : null;
  const leftOut = copiedAs ? secretsOf(value, variables) : [];
  const isUnsure =
    copiedAs !== null &&
    !hasNoBody(method) &&
    (body?.kind === "text"
      ? body.text.trim() !== ""
      : body?.kind === "json" && checkJson(body.text).length > 0);

  const unknown = unknownVariables(value, variables);
  const exposed = secretsInAddress(value, variables);
  // Without the body, which may be long.
  const filled = readyRequest({ method, url, query }, variables, { secrets: false }).url;
  const hasVariables = /\{\{/.test(address);
  const notesId = `${uid}-notes`;
  const ownHeader =
    auth.type !== "none" &&
    headers.find(
      (pair) =>
        isUsed(pair) &&
        pair.key.trim().toLowerCase() ===
          (auth.type === "key" ? auth.name.trim() : "Authorization").toLowerCase(),
    );

  /** Which values are covered: by their names, unless somebody has said otherwise. */
  const covered = (pairs: readonly RequestPair[]): KeyValuePair[] =>
    pairs.map((pair) => ({ ...pair, secret: isSecretPair(pair) }));
  /** The rows whose values were covered when the focus last came to a field. */
  const hidden = useRef(new Set<string>());
  /**
   * Keeps in mind only what somebody has said with the lock, and not what the name says. But a value that was
   * covered stays so when its name is changed, or it would stand there for all to see.
   */
  const uncover = (before: readonly RequestPair[], next: readonly KeyValuePair[]): RequestPair[] =>
    next.map((pair) => {
      const old = before.find(({ id }) => id === pair.id);
      if (!old) return { ...pair, secret: pair.secret || undefined };
      if (pair.secret !== isSecretPair(old)) return pair;
      const isKept = hidden.current.has(pair.id) && !isSecretName(pair.key);
      return { ...pair, secret: old.secret ?? (isKept || undefined) };
    });

  const secretWords = (name: string) => ({
    show: words.show(name),
    hide: words.hide(name),
    shown: words.shown(name),
    hidden: words.hidden(name),
  });
  /** A browser would else put somebody's password for this page into it, or keep the token. */
  const unsaved = {
    ...noSpelling,
    autoComplete: "new-password",
    "data-1p-ignore": "",
    "data-lpignore": "true",
  } as const;

  const authFields =
    auth.type === "bearer" ? (
      <Field>
        <FieldLabel>{words.token}</FieldLabel>
        <PasswordField
          {...unsaved}
          size={size}
          showCapsLock={false}
          labels={secretWords(words.token)}
          className="[&_input]:font-mono"
          value={auth.token}
          onValueChange={(token) => change({ auth: { ...auth, token } })}
        />
      </Field>
    ) : auth.type === "basic" ? (
      <>
        <Field>
          <FieldLabel>{words.username}</FieldLabel>
          <Input
            {...noSpelling}
            size={size}
            className="font-mono"
            value={auth.username}
            onValueChange={(username) => change({ auth: { ...auth, username } })}
          />
        </Field>
        <Field>
          <FieldLabel>{words.password}</FieldLabel>
          <PasswordField
            {...unsaved}
            size={size}
            labels={secretWords(words.password)}
            className="[&_input]:font-mono"
            value={auth.password}
            onValueChange={(password) => change({ auth: { ...auth, password } })}
          />
        </Field>
      </>
    ) : auth.type === "key" ? (
      <>
        <Field>
          <FieldLabel>{words.keyName}</FieldLabel>
          <Input
            {...noSpelling}
            size={size}
            className="font-mono"
            value={auth.name}
            onValueChange={(name) => change({ auth: { ...auth, name } })}
          />
        </Field>
        <Field>
          <FieldLabel>{words.keyValue}</FieldLabel>
          <PasswordField
            {...unsaved}
            size={size}
            showCapsLock={false}
            labels={secretWords(words.keyValue)}
            className="[&_input]:font-mono"
            value={auth.value}
            onValueChange={(key) => change({ auth: { ...auth, value: key } })}
          />
        </Field>
      </>
    ) : null;

  const panels: Record<Tab, { mark: ReactNode; content: ReactNode }> = {
    query: {
      mark: countOf(query) || null,
      content: (
        <KeyValueEditor
          aria-label={words.query}
          size={size}
          parse={false}
          switches
          repeats
          value={query}
          onValueChange={(next) => change({ query: next })}
        />
      ),
    },
    auth: {
      mark: auth.type !== "none" && <InUse>{words.inUse}</InUse>,
      content: (
        <div data-slot="request-builder-auth" className="grid grid-cols-1 gap-4">
          <KindSelect
            size={size}
            label={words.kind}
            value={auth.type}
            options={(["none", "bearer", "basic", "key"] as const).map((kind) => [
              kind,
              words.authKinds[kind],
            ])}
            onChoose={(kind) => chooseAuth(kind as RequestAuth["type"])}
          />
          {authFields}
          {ownHeader && <Note isWarning>{words.ownHeader(ownHeader.key.trim())}</Note>}
        </div>
      ),
    },
    headers: {
      mark: countOf(headers) || null,
      content: (
        <KeyValueEditor
          aria-label={words.headers}
          size={size}
          parse="headers"
          secrets="optional"
          suggestions={commonHeaders}
          switches
          value={covered(headers)}
          onValueChange={(next) => change({ headers: uncover(headers, next) })}
        />
      ),
    },
    body: {
      mark: body && <InUse>{words.inUse}</InUse>,
      content: (
        <div data-slot="request-builder-body" className="grid grid-cols-1 gap-4">
          <KindSelect
            size={size}
            label={words.kind}
            value={body?.kind ?? "none"}
            options={(["none", ...bodyKinds] as const).map((kind) => [kind, words.bodyKinds[kind]])}
            onChoose={(kind) => chooseBody(kind as BodyKind | "none")}
          />
          {body && hasNoBody(method) && <Note isWarning>{words.noBody(method)}</Note>}
          {(body?.kind === "json" || body?.kind === "text") && (
            <CodeField
              key={body.kind}
              aria-label={words.bodyKinds[body.kind]}
              minRows={6}
              size={size}
              value={body.text}
              onValueChange={(text) => change({ body: { ...body, text } })}
              {...(body.kind === "json" && {
                validate: checkJson,
              })}
            />
          )}
          {body?.kind === "form" && (
            <KeyValueEditor
              aria-label={words.bodyKinds.form}
              size={size}
              secrets="optional"
              switches
              repeats
              value={covered(body.pairs)}
              onValueChange={(next) =>
                change({ body: { ...body, pairs: uncover(body.pairs, next) } })
              }
            />
          )}
          {body?.kind === "file" && (
            <FileBody
              file={body.file}
              size={size}
              label={words.file}
              removeLabel={words.removeFile}
              onChange={(file) => change({ body: { ...body, file } })}
            />
          )}
        </div>
      ),
    },
  };

  const button = pending ? words.stop : words.send;
  return usePart(
    "form",
    "request-builder",
    // A container has no width of its own: the last class gives it one where its parent wraps what is in it.
    "@container/request-builder relative grid w-full min-w-0 grid-cols-1 gap-3 [contain-intrinsic-inline-size:min(28rem,75vw)]",
    {
      // Before the page is awake a browser would load it again: this method does nothing outside a dialog.
      method: "dialog",
      noValidate: true,
      ...props,
      onSubmit: (event: FormEvent) => {
        event.preventDefault();
        // It is a form of its own, also in a dialog whose form listens.
        event.stopPropagation();
        send();
      },
      onFocus: (event: FocusEvent<HTMLElement>) => {
        (onFocus as ((event: FocusEvent<HTMLElement>) => void) | undefined)?.(event);
        const pairs = [...headers, ...(body?.kind === "form" ? body.pairs : none)];
        hidden.current = new Set(
          pairs.filter((pair) => pair.value !== "" && isSecretPair(pair)).map(({ id }) => id),
        );
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        (onKeyDown as ((event: KeyboardEvent<HTMLElement>) => void) | undefined)?.(event);
        if (event.key !== "Enter" || event.defaultPrevented || event.nativeEvent.isComposing)
          return;
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault();
          send();
        } else if (event.target instanceof HTMLInputElement && event.target !== input.current) {
          // Somebody who is done with a row would else send a request that isn't ready.
          event.preventDefault();
        }
      },
      children: (
        <>
          <div data-slot="request-builder-line" className="flex flex-wrap gap-2">
            {/* On a phone the address has a line of its own, below its method. */}
            <div
              data-slot="request-builder-target"
              className="flex min-w-0 flex-1 basis-72 @max-[22rem]/request-builder:basis-full @max-[22rem]/request-builder:flex-col"
            >
              <NativeSelect
                aria-label={words.method}
                size={size}
                className="shrink-0 font-medium font-mono focus-within:z-1 @max-[22rem]/request-builder:rounded-b-none @min-[22rem]/request-builder:w-auto @min-[22rem]/request-builder:rounded-e-none"
                value={method}
                onValueChange={(next) => change({ method: next })}
              >
                {(methods.includes(method) ? methods : [method, ...methods]).map((each) => (
                  <option key={each} value={each}>
                    {each}
                  </option>
                ))}
              </NativeSelect>
              <Input
                {...noSpelling}
                ref={input}
                type="text"
                inputMode="url"
                enterKeyHint="send"
                // An address runs from the left in every language.
                dir="ltr"
                size={size}
                aria-label={words.address}
                aria-invalid={isMissing || undefined}
                aria-describedby={notesId}
                placeholder={words.addressHint}
                className="relative min-w-0 font-mono focus-visible:z-1 @max-[22rem]/request-builder:-mt-px @min-[22rem]/request-builder:-ms-px @min-[22rem]/request-builder:flex-1 @max-[22rem]/request-builder:rounded-t-none @min-[22rem]/request-builder:rounded-s-none"
                value={shown}
                onValueChange={typeAddress}
              />
            </div>
            <Button
              type={pending ? "button" : "submit"}
              variant={pending ? "outline" : "default"}
              size={size}
              aria-label={words.sendTo(button, method, pathInAddress(url))}
              className="@max-[27rem]/request-builder:w-full"
              onClick={(event) => {
                if (!pending) return;
                // It is a Send button again before the browser is done with this click, and would send.
                event.preventDefault();
                // The second click of two would stop what the first has sent.
                if (event.detail <= 1) stop();
              }}
            >
              {pending ? <SquareIcon aria-hidden="true" /> : <SendIcon aria-hidden="true" />}
              {button}
            </Button>
          </div>
          <div id={notesId} data-slot="request-builder-notes" className="grid gap-1 empty:hidden">
            {isMissing && (
              <p data-slot="request-builder-missing" className="m-0 text-destructive text-sm">
                {words.noAddress}
              </p>
            )}
            {unknown.length > 0 && (
              <Note isWarning>{words.unknown(unknown.map((name) => `{{${name}}}`))}</Note>
            )}
            {hasVariables && filled !== address && (
              <Note>
                {words.goesTo}{" "}
                <bdi
                  dir="ltr"
                  data-slot="request-builder-filled"
                  className="font-mono text-foreground"
                >
                  {filled}
                </bdi>
              </Note>
            )}
            {exposed.length > 0 && <Note isWarning>{words.exposed(exposed)}</Note>}
          </div>
          {failure != null && failure !== false && (
            <Alert variant="error" size="sm">
              <AlertDescription className="wrap-anywhere">{failure}</AlertDescription>
            </Alert>
          )}
          {tabs.length > 0 && (
            <Tabs defaultValue={tabs[0]}>
              <TabsList variant="line" size={size} overflow="menu">
                {tabs.map((tab) => (
                  <TabsTrigger key={tab} value={tab}>
                    {words[tab]}
                    {panels[tab].mark && (
                      <span
                        data-slot="request-builder-count"
                        className="text-muted-foreground text-xs tabular-nums"
                      >
                        {panels[tab].mark}
                      </span>
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>
              {tabs.map((tab) => (
                <TabsContent key={tab} value={tab}>
                  {panels[tab].content}
                </TabsContent>
              ))}
            </Tabs>
          )}
          {copyAs.length > 0 && (
            <div data-slot="request-builder-copy" className="grid">
              <div data-slot="request-builder-copy-line" className="-ms-2 flex flex-wrap gap-1">
                {copyAs.map((kind) => (
                  <CopyButton
                    key={kind}
                    size="sm"
                    showLabel
                    label={words.copyAs[kind]}
                    value={() => requestToText(value, kind, { variables })}
                    onCopied={() => setCopied({ kind, of: mark() })}
                  />
                ))}
              </div>
              <div
                data-slot="request-builder-copied"
                className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground text-xs/5"
              >
                {/* It is there from the start, or a screen reader wouldn't hear what comes into it. */}
                <p
                  role="status"
                  data-slot="request-builder-left-out"
                  className="wrap-anywhere m-0 min-w-0 not-empty:mt-1"
                >
                  {[leftOut.length > 0 && words.leftOut(leftOut), isUnsure && words.checkBody]
                    .filter(Boolean)
                    .join(" ")}
                </p>
                {copiedAs && leftOut.length > 0 && (
                  <CopyButton
                    size="xs"
                    variant="outline"
                    showLabel
                    label={words.copySecrets}
                    value={() => requestToText(value, copiedAs, { variables, secrets: true })}
                  />
                )}
              </div>
            </div>
          )}
        </>
      ),
    },
    ref,
    { "data-size": size, "data-pending": pending ? "" : undefined },
  );
});

/** Which kind of access, or of body. */
function KindSelect({
  size,
  label,
  value,
  options,
  onChoose,
}: {
  size: "sm" | "md";
  label: string;
  value: string;
  options: readonly (readonly [string, string])[];
  onChoose: (kind: string) => void;
}) {
  return (
    <Field className="w-52 max-w-full">
      <FieldLabel>{label}</FieldLabel>
      <NativeSelect size={size} value={value} onValueChange={(next) => onChoose(next)}>
        {options.map(([kind, name]) => (
          <option key={kind} value={kind}>
            {name}
          </option>
        ))}
      </NativeSelect>
    </Field>
  );
}

/** A dot for those who see it, and a word for the others. */
function InUse({ children }: { children: string }) {
  return (
    <span data-slot="request-builder-in-use" className="relative inline-flex">
      <span
        aria-hidden="true"
        data-slot="request-builder-dot"
        className="size-1.5 rounded-full bg-primary forced-colors:bg-[CanvasText]"
      />
      <span data-slot="request-builder-in-use-text" className="sr-only">
        {children}
      </span>
    </span>
  );
}

/** One file. The field itself can't be filled by a page, so the name stands beside it. */
function FileBody({
  file,
  size,
  label,
  removeLabel,
  onChange,
}: {
  file: File | null;
  size: "sm" | "md";
  label: string;
  removeLabel: string;
  onChange: (file: File | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div data-slot="request-builder-file" className="flex flex-wrap items-center gap-2">
      <Input
        ref={input}
        type="file"
        size={size}
        aria-label={label}
        className="min-w-0 flex-1 basis-56"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
      />
      {file && (
        <>
          <span data-slot="request-builder-file-name" className="wrap-anywhere min-w-0 text-sm">
            {file.name}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (input.current) input.current.value = "";
              input.current?.focus();
              onChange(null);
            }}
          >
            {removeLabel}
          </Button>
        </>
      )}
    </div>
  );
}
