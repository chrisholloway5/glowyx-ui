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
  useAnnounce,
  useFormSubmit,
  useSettingsLock,
} from "glowyx-ui";
import { type ComponentPropsWithoutRef, type ReactNode, useMemo, useRef, useState } from "react";
import { addressesIn, checkerOf, tidy } from "./invite-team-addresses";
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
import { isFocusLost, offered, useKept, whyNot } from "./invite-team-state";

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

/** Gives a field what closes it, with the reason, while the panel around it is locked. */
const WithLock = ({
  children,
}: {
  children: (lock: ReturnType<typeof useSettingsLock>) => ReactNode;
}) => children(useSettingsLock());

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
  const [chosen, setRole] = useState(defaultRole);
  const role = offered(roles, chosen, defaultRole);
  const [note, setNote] = useState("");
  const [refused, setRefused] = useState<Readonly<Record<string, string>>>({});
  // Whoever was invited a moment ago isn't invited twice, also before the page hears of it.
  const [invited, setInvited] = useKept(team.invited);
  const [said, setSaid] = useState<{ text: string; isWrong: boolean }>();
  const [link, setLink] = useKept(givenLink);
  const form = useRef<HTMLFormElement>(null);

  const problemOf = useMemo(
    () =>
      checkerOf(
        { members: team.members, invited, refused },
        { notWhole: labels.notWhole, isMember: labels.isMember, isInvited: labels.isInvited },
      ),
    [team.members, invited, refused, labels.notWhole, labels.isMember, labels.isInvited],
  );
  const good = addresses.filter((address) => problemOf(address) === null);
  const bad = addresses.filter((address) => problemOf(address) !== null);
  const { announce, region } = useAnnounce();

  // A seat is promised to everybody who is invited, so only what is left after that is free.
  const { seats } = team;
  const open = useMemo(() => {
    const isIn = new Set(team.members.map((one) => one.toLowerCase()));
    return new Set(invited.map((one) => one.toLowerCase()).filter((one) => !isIn.has(one))).size;
  }, [team.members, invited]);
  const free = seats ? seats.total - seats.used - open : 0;
  const more = seats ? Math.max(0, good.length - Math.max(0, free)) : 0;
  const { amount, currency } = team.seatPrice;

  const goToField = () =>
    form.current?.querySelector<HTMLElement>("input:not([type=hidden], [aria-hidden])")?.focus();
  const { submit, pending, message, reset } = useFormSubmit<
    Invitation,
    { refused?: Readonly<Record<string, string>> }
  >(
    async (invitation, options) => {
      const answer = await send(invitation, options);
      if (!answer || answer.ok || answer.canceled) return answer;
      return { ok: false, message: whyNot(answer, labels, labels.offline) };
    },
    {
      offlineMessage: labels.offline,
      onDone: (data, sent) => {
        const back = data?.refused ?? {};
        // A server may write them in small letters.
        const isBack = new Set(Object.keys(back).map((address) => address.toLowerCase()));
        const gone = sent.addresses.filter((address) => !isBack.has(address.toLowerCase()));
        const left = sent.addresses.length - gone.length;
        setRefused((before) => ({ ...before, ...back }));
        if (gone.length > 0) setInvited((before) => [...before, ...gone]);
        const isGone = new Set(gone);
        setAddresses((now) => now.filter((address) => !isGone.has(address)));
        // Unless somebody has written on meanwhile.
        if (left === 0) setNote((now) => (now.trim() === sent.note ? "" : now));
        const text =
          left === 0
            ? labels.sent(gone.length)
            : gone.length === 0
              ? labels.noneSent
              : labels.sentSome(gone.length, left);
        setSaid({ text: isSample ? labels.sample : text, isWrong: !isSample && gone.length === 0 });
        const isOnButton = document.activeElement?.matches("[type=submit]");
        if (isFocusLost() || isOnButton) goToField();
      },
    },
  );

  const change = (next: string[]) => {
    setAddresses(next);
    setSaid(undefined);
    // One that is taken out and put in again may be tried once more.
    const isThere = new Set(next.map((address) => address.toLowerCase()));
    setRefused((before) =>
      Object.fromEntries(
        Object.entries(before).filter(([address]) => isThere.has(address.toLowerCase())),
      ),
    );
  };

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
            goToField();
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
              <WithLock>
                {(lock) => (
                  <TagsInput
                    {...lock}
                    inputMode="email"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder={addresses.length === 0 ? labels.placeholder : undefined}
                    value={addresses}
                    onValueChange={change}
                    onPaste={(event) => {
                      // The names out of a mail program would become addresses too.
                      const pasted = event.clipboardData.getData("text").trim();
                      if (!/[<\s,;，；、]/.test(pasted)) return;
                      event.preventDefault();
                      if (lock.readOnly) return;
                      const isThere = new Set(addresses.map((address) => address.toLowerCase()));
                      const found = addressesIn(pasted);
                      const fresh = found.filter((address) => !isThere.has(address.toLowerCase()));
                      if (fresh.length === 0) {
                        if (found[0]) announce(labels.isThere(found[0]));
                        return;
                      }
                      change([...addresses, ...fresh]);
                      announce(labels.added(fresh.length, fresh.filter(problemOf).length));
                    }}
                    separators={[",", ";", "Enter"]}
                    normalize={tidy}
                    validate={problemOf}
                    showClear={addresses.length > 3}
                    labels={{
                      added: (tags) =>
                        labels.added(
                          tags.length,
                          tags.filter((tag) => problemOf(tag) !== null).length,
                        ),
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
                )}
              </WithLock>
              {region}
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
              <WithLock>
                {(lock) => (
                  <Textarea
                    {...lock}
                    rows={2}
                    maxLength={500}
                    value={note}
                    onValueChange={(next) => setNote(next)}
                  />
                )}
              </WithLock>
              <FieldDescription>{labels.noteHint}</FieldDescription>
            </Field>
            <InlineMessage
              size="md"
              tone={message || said?.isWrong ? "error" : isSample ? "info" : "success"}
              toneLabel={message || said?.isWrong ? labels.error : undefined}
              live="polite"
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
                    : free > 0 && labels.free(free, open)}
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
          link={link}
          onChange={(next) => setLink(() => next)}
          actions={linkActions}
          days={linkDays}
          {...{ roles, defaultRole, layout, isSample, labels, Heading, locale, timeZone }}
        />
      )}
    </div>
  );
}
