"use client";

import { cn } from "cn";
import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  type FormResult,
  formatMoney,
  InlineMessage,
  multiplyMoney,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelLock,
  type SettingsPanelProps,
  SettingsPanelTitle,
  TagsInput,
  Textarea,
  useFormSubmit,
} from "glowyx-ui";
import { type ComponentPropsWithoutRef, type ReactNode, useRef, useState } from "react";
import { addressesIn, problemWith, tidy } from "./invite-team-addresses";
import { Choice } from "./invite-team-choice";
import {
  type InviteLink,
  defaultRole as ourDefaultRole,
  labels as ourLabels,
  linkDays as ourLinkDays,
  locale as ourLocale,
  roles as ourRoles,
  team as ourTeam,
  timeZone as ourTimeZone,
  type InviteTeam as Team,
} from "./invite-team-data";
import { LinkPanel } from "./invite-team-link";
import { pretend } from "./invite-team-sample";

export interface Invitation {
  /** Only those without a problem. The others stay in the field. */
  addresses: string[];
  role: string;
  note: string;
}
interface Options {
  /** Aborted once nobody waits for the answer. */
  signal: AbortSignal;
}

/** What your server said. */
export interface InviteActions {
  /** Give back, by its address, why one couldn't go out: it stays in the field and says so. */
  send: (
    invitation: Invitation,
    options: Options,
  ) => Promise<FormResult<{ refused?: Readonly<Record<string, string>> }>>;
  makeLink: (
    link: { role: string; days: number },
    options: Options,
  ) => Promise<FormResult<InviteLink>>;
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
  endLink: (options: Options) => Promise<FormResult<never> | void>;
}

export interface InviteTeamProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "title"> {
  title?: ReactNode;
  team?: Team;
  roles?: typeof ourRoles;
  defaultRole?: string;
  /** The link that is on now. */
  link?: InviteLink | null;
  /** For how many days a link can work. `null` offers no link. */
  linkDays?: readonly number[] | null;
  /** Without them the section says that it is a sample. */
  actions?: InviteActions;
  /** Closes it, with the reason, such as an address of their own that isn't confirmed. */
  locked?: { reason: ReactNode; action?: ReactNode } | null;
  /** `plain` has no cards, for a dialog and for a step of setting up. */
  layout?: SettingsPanelProps["layout"];
  /** Shows "Later" beside the button. */
  onLater?: () => void;
  /** The level of the titles. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
  /** Whose clock the dates go by. */
  timeZone?: string;
}

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";

/** Many addresses at once. What is wrong with one stops none of the others. */
export function InviteTeam({
  title,
  team = ourTeam,
  roles = ourRoles,
  defaultRole = ourDefaultRole,
  link: givenLink = null,
  linkDays = ourLinkDays,
  actions,
  locked = null,
  layout = "card",
  onLater,
  headingLevel = 2,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  className,
  ...props
}: InviteTeamProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";
  const isSample = actions === undefined;
  const { send, ...linkActions } = actions ?? pretend;

  const [addresses, setAddresses] = useState<string[]>([]);
  const [role, setRole] = useState(defaultRole);
  const [note, setNote] = useState("");
  const [refused, setRefused] = useState<Readonly<Record<string, string>>>({});
  const [sentTo, setSentTo] = useState<readonly string[]>([]);
  const [said, setSaid] = useState<{ text: string; isWrong: boolean }>();
  const [link, setLink] = useState({ of: givenLink, is: givenLink });
  const form = useRef<HTMLFormElement>(null);

  // Whoever was invited a moment ago isn't invited twice, also before the page hears of it.
  const known = { members: team.members, invited: [...team.invited, ...sentTo] };
  const problemOf = (address: string) => problemWith(address, known, refused, labels);
  const good = addresses.filter((address) => problemOf(address) === null);
  const bad = addresses.filter((address) => problemOf(address) !== null);

  const more = team.seats ? Math.max(0, team.seats.used + good.length - team.seats.total) : 0;
  const free = team.seats ? team.seats.total - team.seats.used : 0;
  const { amount, currency } = team.seatPrice;

  const { submit, pending, message, reset } = useFormSubmit<
    Invitation,
    { refused?: Readonly<Record<string, string>> }
  >(send, {
    offlineMessage: labels.offline,
    onDone: (data, sent) => {
      const back = data?.refused ?? {};
      const gone = sent.addresses.filter((address) => back[address] === undefined);
      const left = sent.addresses.length - gone.length;
      setRefused((before) => ({ ...before, ...back }));
      setSentTo((before) => [...before, ...gone]);
      setAddresses((now) => now.filter((address) => !gone.includes(address)));
      if (left === 0) setNote("");
      const text = left > 0 ? labels.sentSome(gone.length, left) : labels.sent(gone.length);
      setSaid({ text: isSample ? labels.sample : text, isWrong: false });
      form.current?.querySelector<HTMLElement>("input:not([type=hidden], [aria-hidden])")?.focus();
    },
  });

  return (
    <div
      {...props}
      className={cn(
        "wrap-break-word mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-6 text-foreground",
        className,
      )}
    >
      {/* One wrong address holds the others back in a Form, and here it doesn't. */}
      <form
        ref={form}
        noValidate
        className="contents"
        onSubmit={(event) => {
          event.preventDefault();
          if (pending || locked) return;
          reset();
          setSaid(undefined);
          if (good.length > 0) submit({ addresses: good, role, note: note.trim() });
          else {
            setSaid({ text: bad.length > 0 ? labels.allWrong : labels.none, isWrong: true });
            form.current
              ?.querySelector<HTMLElement>("input:not([type=hidden], [aria-hidden])")
              ?.focus();
          }
        }}
      >
        <SettingsPanel layout={layout} id="invite">
          <SettingsPanelHeader>
            <SettingsPanelTitle render={<Heading />}>{title ?? labels.title}</SettingsPanelTitle>
            <SettingsPanelDescription>{labels.description(team.name)}</SettingsPanelDescription>
          </SettingsPanelHeader>
          {locked && <SettingsPanelLock {...locked} />}
          <SettingsPanelBody>
            <Field name="addresses">
              <FieldLabel>{labels.addresses}</FieldLabel>
              <TagsInput
                inputMode="email"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={addresses.length === 0 ? labels.placeholder : undefined}
                value={addresses}
                onValueChange={(next) => {
                  setAddresses(next);
                  setSaid(undefined);
                }}
                onPaste={(event) => {
                  // The names out of a mail program would become addresses too.
                  const pasted = event.clipboardData.getData("text").trim();
                  if (!/[<\s]/.test(pasted)) return;
                  event.preventDefault();
                  const has = new Set(addresses.map((address) => address.toLowerCase()));
                  const fresh = addressesIn(pasted).filter((address) => {
                    const isNew = !has.has(address.toLowerCase());
                    has.add(address.toLowerCase());
                    return isNew;
                  });
                  setAddresses([...addresses, ...fresh]);
                }}
                separators={[",", ";", "Enter"]}
                normalize={tidy}
                validate={problemOf}
                showClear={addresses.length > 3}
                labels={{
                  added: (tags) =>
                    labels.added(tags.length, tags.filter((tag) => problemOf(tag) !== null).length),
                  removed: labels.removed,
                  cleared: labels.allRemoved,
                  duplicate: labels.isThere,
                  invalid: labels.problem,
                  remove: labels.remove,
                  edit: labels.edit,
                  hint: labels.editHint,
                  clear: labels.clear,
                }}
              />
              <FieldDescription>{labels.addressesHint}</FieldDescription>
              {bad.length > 0 && (
                <div className="wrap-anywhere flex min-w-0 flex-col gap-1 text-sm">
                  <p>{good.length > 0 ? labels.wrong(bad.length) : labels.allWrong}</p>
                  <ul className="flex flex-col gap-1 text-muted-foreground">
                    {bad.slice(0, 3).map((address) => (
                      <li key={address}>{labels.problem(address, problemOf(address) ?? "")}</li>
                    ))}
                    {bad.length > 3 && <li>{labels.moreWrong(bad.length - 3)}</li>}
                  </ul>
                </div>
              )}
            </Field>
            <Field name="role" className="max-w-md">
              <FieldLabel>{labels.role}</FieldLabel>
              <Choice options={roles} value={role} onChange={setRole} />
              <FieldDescription>{roles.find(({ value }) => value === role)?.text}</FieldDescription>
            </Field>
            <Field name="note">
              <FieldLabel>{labels.note}</FieldLabel>
              <Textarea
                rows={2}
                maxLength={500}
                value={note}
                onValueChange={(next) => setNote(next)}
              />
              <FieldDescription>{labels.noteHint}</FieldDescription>
            </Field>
            <InlineMessage
              size="md"
              tone={message || said?.isWrong ? "error" : isSample ? "info" : "success"}
              toneLabel={message || said?.isWrong ? labels.error : undefined}
              live="polite"
              className="empty:hidden"
            >
              {message ?? said?.text}
            </InlineMessage>
          </SettingsPanelBody>
          <SettingsPanelFooter
            note={
              team.seats && (
                <span aria-live="polite">
                  {more > 0
                    ? labels.cost(
                        more,
                        formatMoney(multiplyMoney(amount, more, currency), { currency, locale }),
                      )
                    : free > 0 && labels.free(free)}
                </span>
              )
            }
          >
            {onLater && (
              <Button variant="ghost" size="sm" onClick={onLater} className={breaks}>
                {labels.later}
              </Button>
            )}
            <Button
              type="submit"
              size="sm"
              loading={pending}
              disabled={locked !== null}
              className={breaks}
            >
              {labels.send(good.length)}
            </Button>
          </SettingsPanelFooter>
        </SettingsPanel>
      </form>
      {linkDays && !locked && (
        <LinkPanel
          link={link.of === givenLink ? link.is : givenLink}
          onChange={(is) => setLink({ of: givenLink, is })}
          actions={linkActions}
          days={linkDays}
          {...{ roles, defaultRole, layout, isSample, labels, Heading, locale, timeZone }}
        />
      )}
    </div>
  );
}
