"use client";

import { cn } from "cn";
import {
  Button,
  buttonVariants,
  ConfirmDialog,
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
  type FormResult,
  InlineMessage,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelHeader,
  SettingsPanelLock,
  type SettingsPanelProps,
  SettingsPanelTitle,
  Tabs,
  TabsContent,
  TabsCount,
  TabsIndicator,
  TabsList,
  TabsTrigger,
} from "glowyx-ui";
import { UserPlusIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  type Invitation,
  type JoinRequest,
  type Member,
  type MemberRole,
  type MembersTeam,
  firstRole as ourFirstRole,
  invitations as ourInvitations,
  labels as ourLabels,
  locale as ourLocale,
  me as ourMe,
  members as ourMembers,
  now as ourNow,
  requests as ourRequests,
  roles as ourRoles,
  tableLabels as ourTableLabels,
  team as ourTeam,
  timeZone as ourTimeZone,
} from "./settings-members-data";
import { type MembersPaging, useKept, useMembers } from "./settings-members-pages";
import { PeopleTable } from "./settings-members-people";
import { type People, PeopleContext, PersonSheet, reasonFor } from "./settings-members-person";
import {
  isRaised,
  manages,
  owns,
  type Reason,
  rolesFor,
  whyNoRemoval,
  whyNoRole,
} from "./settings-members-rules";
import { pretend } from "./settings-members-sample";
import {
  InvitedRow,
  type RequestAnswer,
  RequestRow,
  Rows,
  whyNot,
} from "./settings-members-waiting";

interface Options {
  /** Aborted once nobody waits for the answer. */
  signal: AbortSignal;
}
/** What your server said. Nothing in return counts as a success. */
// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
type Answer<Data = never> = Promise<FormResult<Data> | void>;
/** Those it didn't work for, by their ids, each with the reason. The others are done. */
interface Refused {
  refused?: Readonly<Record<string, string>>;
}

export interface MemberActions {
  setRole: (change: { ids: readonly string[]; role: string }, options: Options) => Answer<Refused>;
  suspend: (
    change: { ids: readonly string[]; isSuspended: boolean },
    options: Options,
  ) => Answer<Refused>;
  remove: (ids: readonly string[], options: Options) => Answer<Refused>;
  /** For whoever is looking. Lead away from the page once it has worked. */
  leave: (options: Options) => Answer;
  sendAgain: (id: string, options: Options) => Answer<{ expiresAt?: string }>;
  withdraw: (id: string, options: Options) => Answer;
  /** Lets somebody in who asked, or declines with `null`. */
  answer: (answer: { id: string; role: string | null }, options: Options) => Answer<RequestAnswer>;
}

export interface SettingsMembersProps extends Omit<SettingsPanelProps, "children" | "title"> {
  title?: ReactNode;
  team?: MembersTeam;
  /** Whoever is looking: their id, or with `paging` all about them, as they may be on another page. */
  me?: string | Member;
  /** Everybody, or with `paging` the first page. */
  members?: readonly Member[];
  /** For thousands of people, whom your server searches, sorts and sends page by page. */
  paging?: MembersPaging | null;
  /** `null` for whoever may not see them: then there is no tab for them either. */
  invitations?: readonly Invitation[] | null;
  requests?: readonly JoinRequest[];
  roles?: readonly MemberRole[];
  /** The role that whoever asks gets, until somebody picks another one. */
  firstRole?: string;
  /** Without them the section says that it is a sample. */
  actions?: MemberActions;
  /** Where people are invited: an address, or the id of a panel on the same page. */
  inviteHref?: string;
  /** Called in place of following that address, such as to open a dialog. */
  onInvite?: () => void;
  /** Where the number of seats is changed. `null` leaves the link out. */
  seatsHref?: string | null;
  defaultTab?: Tab;
  /** How many people stand on one page. */
  pageSize?: number;
  loading?: boolean;
  /** Why the list couldn't be loaded. */
  error?: ReactNode;
  onRetry?: () => void;
  /** The time it is, for a page that stands still. Default: the clock. */
  now?: string;
  /** The level of the title. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  tableLabels?: typeof ourTableLabels;
  locale?: string;
  /** Whose clock the times go by. */
  timeZone?: string;
}

type Tab = "members" | "invited" | "requests";

interface Said {
  in: Tab;
  text: string;
  isProblem?: boolean;
  /** Why some stayed as they were. */
  reasons?: readonly string[];
}

/** What is asked before it is done. */
type Question =
  | { kind: "role"; ids: readonly string[]; role: string }
  | { kind: "remove"; ids: readonly string[] }
  | { kind: "leave" };

interface Change {
  ids: readonly string[];
  /** Why it can't be done with somebody, by the rules. The page may have changed since they were chosen. */
  whyNot: (person: Member) => Reason | null;
  /** The role they are to get. It shows at once, and goes back if it doesn't work. */
  role?: string;
  /** Gets those of them it can be done with. */
  send: (ids: readonly string[], options: Options) => Answer<Refused>;
  apply: (person: Member) => Member | null;
  done: (who: string) => string;
}

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";
const without = <Value,>(all: Readonly<Record<string, Value>>, ids: readonly string[]) =>
  Object.fromEntries(Object.entries(all).filter(([id]) => !ids.includes(id)));

/** Who is in the workspace and what they may do, who was asked, and who asks. */
export function SettingsMembers({
  title,
  team = ourTeam,
  me: whoLooks = ourMe,
  members: givenMembers,
  paging = null,
  invitations: givenInvitations,
  requests: givenRequests,
  roles = ourRoles,
  firstRole = ourFirstRole,
  actions,
  inviteHref = "#invite",
  onInvite,
  seatsHref = "#seats",
  defaultTab = "members",
  pageSize = 25,
  loading = false,
  error,
  onRetry,
  now = givenMembers || paging ? undefined : ourNow,
  headingLevel = 2,
  labels: ownLabels,
  tableLabels = ourTableLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  // Settings Shell leads here by it.
  id = "members",
  className,
  ...props
}: SettingsMembersProps) {
  const isOurs = givenMembers === undefined && !paging;
  const first = givenMembers ?? (isOurs ? ourMembers : none);
  const { members, total, owners, change, ...pages } = useMembers(first, paging, roles);
  const [invitations, changeInvitations] = useKept(
    givenInvitations ?? (isOurs && givenInvitations !== null ? ourInvitations : none),
  );
  const [requests, changeRequests] = useKept(givenRequests ?? (isOurs ? ourRequests : none));
  const hidesInvitations = givenInvitations === null;
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";
  const Below = `h${headingLevel + 1}` as "h3";
  const isSample = actions === undefined;
  const { setRole, suspend, remove, leave, ...rest } = actions ?? pretend;
  const panel = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const [waiting, setWaiting] = useState<People["waiting"]>({});
  const [problems, setProblems] = useState<People["problems"]>({});
  const [savedId, setSavedId] = useState<string>();
  const [said, setSaid] = useState<Said>();
  const [question, setQuestion] = useState<Question>();
  const [isAsking, setIsAsking] = useState(false);
  const [openId, setOpenId] = useState<string>();
  const [isOpen, setIsOpen] = useState(false);
  const [hasLeft, setHasLeft] = useState(false);
  const [today] = useState(() => (now ? Date.parse(now) : Date.now()));
  /** Whose row takes the focus after a removal. */
  const next = useRef<string>(undefined);

  const gone = useRef<AbortController>(null);
  useEffect(() => {
    const controller = new AbortController();
    gone.current = controller;
    return () => controller.abort();
  }, []);

  const myId = typeof whoLooks === "string" ? whoLooks : whoLooks.id;
  const me =
    members.find((one) => one.id === myId) ?? (typeof whoLooks === "string" ? undefined : whoLooks);
  const look = { me, owners, roles };
  const canManage = manages(look);
  /** Nobody counts what hasn't come yet. */
  const isThere = !loading && !error;
  const owner = members.find((one) => owns(one, roles));
  // A tab that has been there stays, or it would go from under the person who answered the last one.
  const [hasAsked, setHasAsked] = useState(requests.length > 0);
  if (!hasAsked && requests.length > 0) setHasAsked(true);
  // The sheet closes when somebody else has removed the person in it.
  const open = members.find((one) => one.id === openId);
  if (isOpen && !open) setIsOpen(false);
  const who = (ids: readonly string[]) =>
    ids.length === 1
      ? (members.find((one) => one.id === ids[0])?.name ?? "")
      : labels.some(ids.length);

  const say = (tab: Tab, text: string) =>
    setSaid({ in: tab, text: isSample ? labels.sample : text });
  // The button that was pressed goes with the whole table.
  useEffect(() => {
    const title = heading.current;
    if (!hasLeft || !title) return;
    const { activeElement, body } = title.ownerDocument;
    if (!activeElement || activeElement === body) title.focus();
  }, [hasLeft]);
  const saidIn = (tab: Tab) => (said?.in === tab ? said.text : "");

  /** Those for whom an answer is on its way. In a ref, since two presses can come before React renders. */
  const busy = useRef(new Set<string>());

  /** Those it can't be done with, each with the reason in words. */
  function heldBack({ ids, whyNot }: Change): Record<string, string> {
    const held: Record<string, string> = {};
    for (const id of ids) {
      const person = members.find((one) => one.id === id);
      const why = !person
        ? labels.whyGone
        : busy.current.has(id)
          ? labels.whyWaiting
          : reasonFor(whyNot(person), person, labels);
      if (why) held[id] = why;
    }
    return held;
  }

  /**
   * Does it, and returns why it didn't work for anybody, if so. `null` when the person has stopped it
   * themselves.
   */
  async function run(wanted: Change): Promise<string | null | undefined> {
    const { role, send, apply, done } = wanted;
    const held = heldBack(wanted);
    const ids = wanted.ids.filter((one) => !(one in held));
    const isOne = wanted.ids.length === 1;
    setSaid(undefined);
    setSavedId(undefined);
    setProblems((last) => without(last, wanted.ids));
    if (ids.length === 0 && isOne) return Object.values(held)[0];

    let answer: FormResult<Refused> = { ok: true };
    if (ids.length > 0) {
      for (const one of ids) busy.current.add(one);
      setWaiting((last) => ({
        ...last,
        ...Object.fromEntries(ids.map((one) => [one, role ?? null])),
      }));
      const signal = gone.current?.signal ?? new AbortController().signal;
      try {
        answer = (await send(ids, { signal })) ?? answer;
      } catch (error) {
        console.error(error);
        answer = { ok: false };
      }
      for (const one of ids) busy.current.delete(one);
      if (signal.aborted) return;
      setWaiting((last) => without(last, ids));
    }
    if (!answer.ok) return answer.canceled ? null : whyNot(answer, labels);

    const refused = { ...held, ...answer.data?.refused };
    const went = ids.filter((one) => refused[one] === undefined);
    change(went, apply);
    setProblems((last) => ({ ...last, ...refused }));
    // In the row of one person it stands already.
    if (went.length === 0 && isOne) return;
    if (role && !isSample && went.length === 1) setSavedId(went[0]);
    const stayed = wanted.ids.length - went.length;
    const text = [
      went.length > 0 && (isSample ? labels.sample : done(who(went))),
      stayed > 0 && labels.someStayed(stayed),
    ];
    setSaid({
      in: "members",
      text: text.filter(Boolean).join(" "),
      reasons: isOne ? [] : reasonsFor(refused),
    });
  }

  /** Each reason once, with the names of those it holds for. */
  const reasonsFor = (refused: Readonly<Record<string, string>>) => {
    const names = new Map<string, string[]>();
    for (const [id, reason] of Object.entries(refused)) {
      names.set(reason, [...(names.get(reason) ?? []), who([id])]);
    }
    const list = new Intl.ListFormat(locale, { type: "conjunction" });
    return [...names].map(([reason, all]) => labels.stayedWhy(list.format(all), reason));
  };

  const roleChange = (ids: readonly string[], role: string): Change => ({
    ids,
    role,
    whyNot: (person) =>
      whyNoRole(person, look) ??
      (rolesFor(look).some((one) => one.id === role) ? null : "no-right"),
    send: (ids, options) => setRole({ ids, role }, options),
    apply: (person) => ({ ...person, role }),
    done: (who) => labels.isNow(who, roles.find((one) => one.id === role)?.name ?? role),
  });

  /** Does what needs no question. Why it didn't work stands in the row, and for several above them. */
  const runAtOnce = async (change: Change) => {
    const problem = await run(change);
    const [id] = change.ids;
    if (!problem || id === undefined) return;
    if (change.ids.length > 1) setSaid({ in: "members", text: problem, isProblem: true });
    else setProblems((last) => ({ ...last, [id]: problem }));
  };

  const ask = (asked: Question) => {
    // Nobody has been removed yet, so the focus goes back to where the question came from.
    next.current = undefined;
    setQuestion(asked);
    setIsAsking(true);
  };

  const people: People = {
    ...look,
    members,
    labels,
    locale,
    timeZone,
    now: today,
    waiting,
    problems,
    savedId,
    setRole: (ids, role) => {
      const isMore = members.some((one) => ids.includes(one.id) && isRaised(one.role, role, roles));
      if (isMore) ask({ kind: "role", ids, role });
      else return runAtOnce(roleChange(ids, role));
    },
    suspend: (ids, isSuspended) =>
      runAtOnce({
        ids,
        whyNot: (person) => whyNoRemoval(person, look),
        send: (ids, options) => suspend({ ids, isSuspended }, options),
        apply: (person) => ({ ...person, status: isSuspended ? "suspended" : "active" }),
        done: isSuspended ? labels.isSuspended : labels.isBack,
      }),
    remove: (ids) => ask({ kind: "remove", ids }),
    leave: () => ask({ kind: "leave" }),
    open: (id) => {
      next.current = undefined;
      setOpenId(id);
      setIsOpen(true);
    },
  };

  const rowOf = (id: string | undefined) =>
    [...(panel.current?.querySelectorAll<HTMLElement>("[data-member]") ?? [])].find(
      ({ dataset }) => dataset.member === id,
    );
  /** The button that opens the row's person, or the title when there is no row. */
  const focusOf = (id: string | undefined) =>
    rowOf(id)?.querySelector<HTMLElement>("[data-slot=data-table-row-button]") ?? heading.current;

  async function agree() {
    if (!question) return;
    let problem: string | null | undefined;
    if (question.kind === "leave") {
      const signal = gone.current?.signal ?? new AbortController().signal;
      const answer = await leave({ signal });
      if (answer && !answer.ok) {
        if (answer.canceled) return;
        throw new Error(whyNot(answer, labels));
      }
      if (isSample) say("members", labels.sample);
      else setHasLeft(true);
      setIsOpen(false);
      return;
    }
    const { ids } = question;
    if (question.kind === "role") {
      problem = await run(roleChange(ids, question.role));
    } else {
      const rows = [...(panel.current?.querySelectorAll<HTMLElement>("[data-member]") ?? [])];
      const order = rows.map(({ dataset }) => dataset.member ?? "");
      const isLeft = (id: string) => !ids.includes(id);
      const from = order.findIndex((id) => !isLeft(id));
      next.current = order.slice(from).find(isLeft) ?? order.filter(isLeft).at(-1);
      problem = await run({
        ids,
        whyNot: (person) => whyNoRemoval(person, look),
        send: remove,
        apply: () => null,
        done: labels.isRemoved,
      });
      if (problem === undefined) setIsOpen(false);
    }
    if (problem) throw new Error(problem);
  }

  const asked = question && question.kind !== "leave" ? question.ids : [];
  const role =
    question?.kind === "role" ? roles.find((one) => one.id === question.role) : undefined;
  /** `undefined` as soon as they aren't known of one: a sum without them would say too little. */
  const plansOf = (ids: readonly string[]) =>
    ids.reduce<number | undefined>((sum, id) => {
      const plans = members.find((one) => one.id === id)?.plans;
      return sum === undefined || plans === undefined ? undefined : sum + plans;
    }, 0);
  const words =
    question?.kind === "role"
      ? {
          title: labels.raise(who(asked), role?.name ?? ""),
          description: labels.raiseText(role?.text ?? ""),
          action: labels.doRaise(role?.name ?? ""),
        }
      : question?.kind === "remove"
        ? {
            title: labels.askRemove(who(asked)),
            description: labels.removeText(plansOf(asked)),
            action: labels.remove,
            variant: "destructive" as const,
          }
        : {
            title: labels.askLeave(team.name),
            description: labels.leaveText(me?.plans),
            action: labels.doLeave,
            variant: "destructive" as const,
          };
  const dialog = (
    <ConfirmDialog
      {...words}
      open={isAsking}
      onOpenChange={setIsAsking}
      onConfirm={agree}
      cancel={labels.cancel}
      labels={{ failed: labels.offline }}
      finalFocus={() => (next.current ? focusOf(next.current) : true) ?? true}
    />
  );

  const inviteWords = (
    <>
      <UserPlusIcon aria-hidden="true" />
      {labels.invite}
    </>
  );
  const invite = onInvite ? (
    <Button size="sm" className={breaks} onClick={onInvite}>
      {inviteWords}
    </Button>
  ) : (
    <a href={inviteHref} className={cn(buttonVariants({ size: "sm" }), breaks)}>
      {inviteWords}
    </a>
  );

  const tone = isSample ? "info" : "success";
  return (
    <SettingsPanel
      {...props}
      ref={panel}
      id={id}
      className={cn("wrap-break-word mx-auto max-w-4xl", className)}
    >
      <SettingsPanelHeader className="flex-row flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <SettingsPanelTitle render={<Heading />} ref={heading} tabIndex={-1}>
            {title ?? labels.title}
          </SettingsPanelTitle>
          {!hasLeft && isThere && (
            <SettingsPanelDescription>
              <span suppressHydrationWarning>{labels.count(total, team.seats)}</span>{" "}
              {seatsHref && canManage && (
                <a
                  href={seatsHref}
                  className="font-medium text-foreground underline underline-offset-4"
                >
                  {labels.moreSeats}
                </a>
              )}
            </SettingsPanelDescription>
          )}
        </div>
        {canManage && !hasLeft && invite}
      </SettingsPanelHeader>
      {!canManage && !hasLeft && isThere && (
        <SettingsPanelLock reason={labels.noRight(owner?.name)} />
      )}
      <SettingsPanelBody>
        {hasLeft ? (
          <p role="status">{labels.left(team.name)}</p>
        ) : (
          <PeopleContext.Provider value={people}>
            <Tabs
              defaultValue={hidesInvitations && defaultTab === "invited" ? "members" : defaultTab}
              className="@container/members min-w-0"
            >
              <TabsList variant="line" aria-label={labels.tabs}>
                <TabsTrigger value="members">
                  {labels.members}
                  {isThere && <TabsCount value={total} max={9999} locale={locale} />}
                </TabsTrigger>
                {!hidesInvitations && (
                  <TabsTrigger value="invited">
                    {labels.invited}
                    {isThere && <TabsCount value={invitations.length} max={9999} locale={locale} />}
                  </TabsTrigger>
                )}
                {hasAsked && (
                  <TabsTrigger value="requests">
                    {labels.requests}
                    {isThere && <TabsCount value={requests.length} max={9999} locale={locale} />}
                  </TabsTrigger>
                )}
                <TabsIndicator />
              </TabsList>
              <TabsContent value="members" className="flex min-w-0 flex-col gap-6 pt-4">
                <PeopleTable
                  words={tableLabels}
                  first={first.map(({ id }) => id)}
                  {...{ paging, pages, total, pageSize, loading, error, onRetry }}
                >
                  {/* It has its room from the start, so that the rows stay where they are. */}
                  <div aria-live="polite" className="flex min-h-6 min-w-0 flex-col gap-1">
                    {said?.in === "members" && (
                      <>
                        <InlineMessage
                          size="md"
                          tone={said.isProblem ? "error" : tone}
                          toneLabel={said.isProblem ? labels.error : undefined}
                          live={false}
                        >
                          {said.text}
                        </InlineMessage>
                        {said.reasons && said.reasons.length > 0 && (
                          <ul className="wrap-anywhere flex flex-col gap-0.5 text-muted-foreground text-sm">
                            {said.reasons.map((reason) => (
                              <li key={reason}>{reason}</li>
                            ))}
                          </ul>
                        )}
                      </>
                    )}
                  </div>
                </PeopleTable>
                {total === 1 && !hidesInvitations && invitations.length === 0 && !loading && (
                  <EmptyState>
                    <EmptyStateTitle render={<Below />}>{labels.alone}</EmptyStateTitle>
                    <EmptyStateDescription>{labels.aloneText}</EmptyStateDescription>
                  </EmptyState>
                )}
              </TabsContent>
              <TabsContent value="invited" className="min-w-0 pt-4">
                <Rows
                  label={labels.invitations}
                  empty={labels.noInvitations}
                  rows={invitations}
                  said={saidIn("invited")}
                  tone={tone}
                >
                  {(invitation, onGone) => (
                    <InvitedRow
                      invitation={invitation}
                      actions={rest}
                      onSent={(expiresAt) => {
                        if (expiresAt) {
                          changeInvitations((all) =>
                            all.map((one) =>
                              one.id === invitation.id ? { ...one, expiresAt } : one,
                            ),
                          );
                        }
                        say("invited", labels.isSent(invitation.email));
                      }}
                      onWithdrawn={() => {
                        onGone();
                        changeInvitations((all) => all.filter(({ id }) => id !== invitation.id));
                        say("invited", labels.isWithdrawn(invitation.email));
                      }}
                    />
                  )}
                </Rows>
              </TabsContent>
              <TabsContent value="requests" className="min-w-0 pt-4">
                <Rows
                  label={labels.waiting}
                  empty={labels.noRequests}
                  rows={requests}
                  said={saidIn("requests")}
                  tone={tone}
                >
                  {(request, onGone) => (
                    <RequestRow
                      request={request}
                      firstRole={firstRole}
                      answer={rest.answer}
                      onAnswered={(role, data) => {
                        const { name } = request;
                        onGone();
                        changeRequests((all) => all.filter(({ id }) => id !== request.id));
                        const by = data?.answeredBy;
                        const text = by
                          ? data.isLetIn
                            ? labels.wasLetIn(name, by)
                            : labels.wasDeclined(name, by)
                          : role === null
                            ? labels.isDeclined(name)
                            : labels.isLetIn(
                                name,
                                roles.find(({ id }) => id === role)?.name ?? role,
                              );
                        say("requests", text);
                      }}
                    />
                  )}
                </Rows>
              </TabsContent>
            </Tabs>
            <PersonSheet
              person={open}
              isOpen={isOpen}
              onClose={() => setIsOpen(false)}
              returnFocus={() => focusOf(next.current ?? openId)}
            >
              {isOpen && dialog}
            </PersonSheet>
            {!isOpen && dialog}
          </PeopleContext.Provider>
        )}
      </SettingsPanelBody>
    </SettingsPanel>
  );
}

const none: readonly never[] = [];
