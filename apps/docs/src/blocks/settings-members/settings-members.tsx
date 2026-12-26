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
import { PeopleTable } from "./settings-members-people";
import { type People, PeopleContext, PersonSheet } from "./settings-members-person";
import { isRaised, manages } from "./settings-members-rules";
import { pretend } from "./settings-members-sample";
import { InvitedRow, type RequestAnswer, RequestRow, Rows } from "./settings-members-waiting";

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
  /** The id of whoever is looking. */
  me?: string;
  /** Everybody. Which one is the last owner can't be told from the first page of a long list. */
  members?: readonly Member[];
  invitations?: readonly Invitation[];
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

/** What has worked here counts until the page hands in something newer. */
function useKept<List>(given: List) {
  const [last, setLast] = useState({ of: given, is: given });
  const latest = useRef(given);
  useEffect(() => {
    latest.current = given;
  });
  const change = (update: (list: List) => List) => {
    const of = latest.current;
    setLast((last) => ({ of, is: update(last.of === of ? last.is : of) }));
  };
  return [last.of === given ? last.is : given, change] as const;
}

type Tab = "members" | "invited" | "requests";

/** What is asked before it is done. */
type Question =
  | { kind: "role"; ids: readonly string[]; role: string }
  | { kind: "remove"; ids: readonly string[] }
  | { kind: "leave" };

interface Change {
  ids: readonly string[];
  /** The role they are to get. It shows at once, and goes back if it doesn't work. */
  role?: string;
  send: (options: Options) => Answer<Refused>;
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
  me: myId = ourMe,
  members: givenMembers,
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
  now = givenMembers ? undefined : ourNow,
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
  const isOurs = givenMembers === undefined;
  const [members, changeMembers] = useKept(givenMembers ?? ourMembers);
  const [invitations, changeInvitations] = useKept(
    givenInvitations ?? (isOurs ? ourInvitations : none),
  );
  const [requests, changeRequests] = useKept(givenRequests ?? (isOurs ? ourRequests : none));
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
  const [said, setSaid] = useState<{ in: Tab; text: string }>();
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

  const me = members.find((one) => one.id === myId);
  const look = { me, members, roles };
  const canManage = manages(look);
  /** Nobody counts what hasn't come yet. */
  const isThere = !loading && !error;
  const highest = Math.max(...roles.map(({ rank }) => rank));
  const owner = members.find(
    ({ role, status }) =>
      status === "active" && roles.find((one) => one.id === role)?.rank === highest,
  );
  const who = (ids: readonly string[]) =>
    ids.length === 1
      ? (members.find((one) => one.id === ids[0])?.name ?? "")
      : labels.some(ids.length);

  const say = (tab: Tab, text: string) =>
    setSaid({ in: tab, text: isSample ? labels.sample : text });
  const saidIn = (tab: Tab) => (said?.in === tab ? said.text : "");

  /** Does it, and returns why it didn't work for anybody, if so. */
  async function run({ ids, role, send, apply, done }: Change): Promise<string | undefined> {
    setSaid(undefined);
    setSavedId(undefined);
    setProblems((last) => without(last, ids));
    setWaiting((last) => ({
      ...last,
      ...Object.fromEntries(ids.map((one) => [one, role ?? null])),
    }));
    const signal = gone.current?.signal ?? new AbortController().signal;
    let answer: FormResult<Refused>;
    try {
      answer = (await send({ signal })) ?? { ok: true };
    } catch {
      answer = { ok: false };
    }
    if (signal.aborted) return;
    setWaiting((last) => without(last, ids));
    if (!answer.ok) return answer.canceled ? undefined : (answer.message ?? labels.offline);

    const refused = answer.data?.refused ?? {};
    const went = ids.filter((one) => refused[one] === undefined);
    const stayed = ids.length - went.length;
    changeMembers((all) =>
      all.flatMap((person) => (went.includes(person.id) ? (apply(person) ?? []) : person)),
    );
    setProblems((last) => ({ ...last, ...refused }));
    if (went.length === 0) return;
    if (role && !isSample && went.length === 1) setSavedId(went[0]);
    const text = [done(who(went)), stayed > 0 && labels.someStayed(stayed)];
    say("members", text.filter(Boolean).join(" "));
  }

  const roleChange = (ids: readonly string[], role: string): Change => ({
    ids,
    role,
    send: (options) => setRole({ ids, role }, options),
    apply: (person) => ({ ...person, role }),
    done: (who) => labels.isNow(who, roles.find((one) => one.id === role)?.name ?? role),
  });

  /** Does what needs no question. Why it didn't work stands in the rows. */
  const runAtOnce = async (change: Change) => {
    const problem = await run(change);
    if (problem) {
      setProblems((last) => ({
        ...last,
        ...Object.fromEntries(change.ids.map((one) => [one, problem])),
      }));
    }
  };

  const ask = (next: Question) => {
    setQuestion(next);
    setIsAsking(true);
  };

  const people: People = {
    ...look,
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
        send: (options) => suspend({ ids, isSuspended }, options),
        apply: (person) => ({ ...person, status: isSuspended ? "suspended" : "active" }),
        done: isSuspended ? labels.isSuspended : labels.isBack,
      }),
    remove: (ids) => ask({ kind: "remove", ids }),
    leave: () => ask({ kind: "leave" }),
    open: (id) => {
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
    let problem: string | undefined;
    next.current = undefined;
    if (question.kind === "leave") {
      const signal = gone.current?.signal ?? new AbortController().signal;
      const answer = await leave({ signal });
      if (answer && !answer.ok) throw new Error(answer.message ?? labels.offline);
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
        send: (options) => remove(ids, options),
        apply: () => null,
        done: labels.isRemoved,
      });
      if (!problem) setIsOpen(false);
    }
    if (problem) throw new Error(problem);
  }

  const asked = question && question.kind !== "leave" ? question.ids : [];
  const role =
    question?.kind === "role" ? roles.find((one) => one.id === question.role) : undefined;
  const plansOf = (ids: readonly string[]) =>
    members.reduce((sum, one) => sum + (ids.includes(one.id) ? (one.plans ?? 0) : 0), 0);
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
            description: labels.leaveText(me?.plans ?? 0),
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
              {labels.count(members.length, team.seats)}{" "}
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
            <Tabs defaultValue={defaultTab} className="@container/members min-w-0">
              <TabsList variant="line" aria-label={labels.tabs}>
                <TabsTrigger value="members">
                  {labels.members}
                  {isThere && <TabsCount value={members.length} max={9999} locale={locale} />}
                </TabsTrigger>
                <TabsTrigger value="invited">
                  {labels.invited}
                  {isThere && <TabsCount value={invitations.length} max={9999} locale={locale} />}
                </TabsTrigger>
                {(givenRequests ?? (isOurs ? ourRequests : none)).length > 0 && (
                  <TabsTrigger value="requests">
                    {labels.requests}
                    {isThere && <TabsCount value={requests.length} max={9999} locale={locale} />}
                  </TabsTrigger>
                )}
                <TabsIndicator />
              </TabsList>
              <TabsContent value="members" className="flex min-w-0 flex-col gap-6 pt-4">
                <PeopleTable words={tableLabels} {...{ pageSize, loading, error, onRetry }}>
                  {/* It has its room from the start, so that the rows stay where they are. */}
                  <InlineMessage size="md" tone={tone} live="polite" className="min-h-6">
                    {saidIn("members")}
                  </InlineMessage>
                </PeopleTable>
                {members.length === 1 && invitations.length === 0 && !loading && (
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
              person={members.find((one) => one.id === openId)}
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
