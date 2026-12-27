"use client";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  type FormResult,
  SessionTimeout,
  StepUpProvider,
  useInterval,
  useStableCallback,
  useStepUp,
} from "glowyx-ui";
import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { look as siteLook } from "@/content/look";
import { front, site } from "@/content/site";
import type { Act, DataOf, InputOf, Me } from "@/lib/acts";
import { answerTo, askFor, onAnswer, type Reading, refresh, roundNow } from "@/lib/answers";
import { ask } from "@/lib/ask";
import { isSameLook, useLook } from "@/lib/look";
import { useGo } from "@/lib/use-go";
import { silent } from "@/lib/words";
import { ConfirmIdentity } from "./confirm-identity";
import { SignInAgain } from "./sign-in-again";

/** What the tabs of one browser tell each other. SessionTimeout listens to it as well. */
const CHANNEL = "glowyx-session";
/** While somebody is there, the server hears of it so often, in milliseconds. */
const SIGN_OF_LIFE = 5 * 60_000;

type Send = <Name extends Act>(
  act: Name,
  input: InputOf<Name>,
) => Promise<FormResult<DataOf<Name>>>;

interface SessionValue {
  /** Who is signed in. Not there until the server has said it. */
  me: Me | undefined;
  /** Why the server hasn't said it. */
  problem: string | undefined;
  again: () => void;
  send: Send;
  signOut: () => Promise<void>;
  /** Whether the account was closed on this page. Then nobody is asked to sign in again. */
  isClosed: boolean;
  /** Says so, also to the other tabs. */
  close: () => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs the layout of app/(inside) around it.");
  return session;
}

/** Every other tab of this browser hears that nobody is signed in any more. */
function tellOthers() {
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage({ type: "out" });
  channel.close();
}

/** Where somebody comes back to after signing in: this page, and the place on it. */
const signInHref = () => {
  const { pathname, search, hash } = window.location;
  return `${front.signIn.href}?next=${encodeURIComponent(pathname + search + hash)}`;
};

/**
 * Stands round every page behind the door. It asks who is there, leads whoever isn't signed in to the door, and
 * keeps a page as it is when its session ends: whoever signs in again goes on where they were.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const go = useGo();
  const { look, put } = useLook(siteLook.brand);
  const [me, setMe] = useState<Me>();
  const [problem, setProblem] = useState<string>();
  const [endsAt, setEndsAt] = useState<string | null>(null);
  /** Who has signed in with this browser since. */
  const [other, setOther] = useState<string>();
  const [isLeaving, setIsLeaving] = useState(false);
  /** The page on which the account was closed. */
  const [closedOn, setClosedOn] = useState<string>();
  const path = usePathname();
  const isClosed = closedOn !== undefined;
  const isElsewhere = isClosed && closedOn !== path;
  const whose = useRef<string | null>(null);
  const waiting = useRef(new Set<(isIn: boolean) => void>());

  const settle = useStableCallback((isIn: boolean) => {
    for (const goOn of [...waiting.current]) goOn(isIn);
    waiting.current.clear();
  });

  const load = useStableCallback(async () => {
    if (isClosed) return;
    setProblem(undefined);
    try {
      const answer = await ask("me", null, { isReading: true });
      if (!answer.ok) {
        if (whose.current === null) go(signInHref(), { replace: true });
        else if (answer.signedOut) setEndsAt(new Date(0).toISOString());
        return;
      }
      if (whose.current !== null && whose.current !== answer.data.id) {
        setOther(answer.data.name);
        return;
      }
      whose.current = answer.data.id;
      setMe(answer.data);
      setEndsAt(answer.data.endsAt);
      const { appearance } = answer.data;
      // It may have been changed on another device since.
      if (appearance && !isSameLook(appearance, look)) put(appearance);
    } catch {
      setProblem(silent);
    }
  });

  /** Waits in front of a page whose session has ended, until somebody has signed in again. */
  const signedInAgain = () => {
    setEndsAt(new Date(0).toISOString());
    return new Promise<boolean>((resolve) => waiting.current.add(resolve));
  };

  const send = useStableCallback(async (act: Act, input: never) => {
    for (let tries = 0; ; tries += 1) {
      const answer = await ask(act, input, { as: whose.current });
      if (answer.ok) return answer;
      if (answer.isOther) {
        setOther(answer.message);
        return { ok: false, canceled: true };
      }
      if (!answer.signedOut || tries > 1) return answer;
      // Nobody was here yet, so nothing is lost: `load` leads to the door.
      if (whose.current === null) return { ok: false, canceled: true };
      if (!(await signedInAgain())) return { ok: false, canceled: true };
    }
  }) as Send;

  const signOut = useStableCallback(async () => {
    const answer = await ask("signOut", null);
    if (!answer.ok) throw new Error(answer.message);
    tellOthers();
    leave(front.signIn.href);
  });

  const close = useStableCallback(() => {
    setClosedOn(path);
    tellOthers();
  });

  /** Loads anew, so that nothing of theirs stays in the memory of the page. It is empty before that. */
  const leave = (href: string) => {
    setIsLeaving(true);
    window.location.replace(href);
  };

  useEffect(() => {
    void load();
    // The browser may bring this page back from before somebody signed out.
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [load]);

  // Whoever comes back to the window sees what others have done meanwhile, and whether it is still them.
  useEffect(() => {
    let left = Date.now();
    const onLeave = () => {
      left = Date.now();
    };
    const onReturn = () => {
      if (Date.now() - left < 30_000) return;
      refresh();
    };
    window.addEventListener("blur", onLeave);
    window.addEventListener("focus", onReturn);
    return () => {
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("focus", onReturn);
    };
  }, []);

  // Something was changed, and it may be the name on the plate or what waits on a page.
  const round = useSyncExternalStore(onAnswer, roundNow, () => 0);
  useEffect(() => {
    if (round > 0) void load();
  }, [round, load]);

  // Typing is a sign of life too, which the server would know nothing of.
  const stay = useStableCallback(async () => {
    if (isClosed) return;
    const answer = await ask("stay", null, { as: whose.current });
    if (answer.ok) setEndsAt(answer.data.endsAt);
    else if (answer.signedOut) setEndsAt(new Date(0).toISOString());
    return answer.ok ? answer.data.endsAt : undefined;
  });
  useEffect(() => {
    let last = Date.now();
    const onSign = () => {
      if (whose.current === null || Date.now() - last < SIGN_OF_LIFE) return;
      last = Date.now();
      stay().catch(() => {});
    };
    window.addEventListener("keydown", onSign);
    window.addEventListener("pointerdown", onSign);
    return () => {
      window.removeEventListener("keydown", onSign);
      window.removeEventListener("pointerdown", onSign);
    };
  }, [stay]);

  // Somebody signs in again in another tab, and this one goes on as well.
  useEffect(() => {
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = ({ data }) => {
      const isIn = data?.type !== "out" && typeof data?.end === "number" && data.end > Date.now();
      if (!isIn || waiting.current.size === 0) return;
      setEndsAt(new Date(data.end).toISOString());
      settle(true);
    };
    return () => channel.close();
  }, [settle]);

  // Also by the Back button: the pages before still hold what was theirs.
  useEffect(() => {
    if (isElsewhere) window.location.replace(front.start.href);
  }, [isElsewhere]);

  const value = { me, problem, again: load, send, signOut, isClosed, close };
  if (isLeaving || isElsewhere) return null;
  return (
    <SessionContext.Provider value={value}>
      <StepUpProvider
        methods={me?.proofs ?? ["password"]}
        account={{ name: me?.name, email: me?.email }}
        verify={(method, given) => send("prove", { method, value: given ?? "" })}
        dialog={ConfirmIdentity}
      >
        {children}
      </StepUpProvider>
      {!isClosed && (
        <SessionTimeout
          expiresAt={endsAt}
          onExtend={async () => {
            const next = await stay();
            if (!next) throw new Error(silent);
            return next;
          }}
          onSignOut={signOut}
          locale={site.locale}
          expired={(renew) => (
            <SignInAgain
              email={me?.email ?? ""}
              onIn={(next) => {
                setEndsAt(next);
                renew(next);
                settle(true);
              }}
              onLeave={() => leave(signInHref())}
            />
          )}
        />
      )}
      <AlertDialog open={other !== undefined} onOpenChange={(open) => !open && setOther(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Somebody else has signed in</AlertDialogTitle>
            <AlertDialogDescription>
              This browser belongs to another account now, so nothing was saved here. If you have
              written something on this page, copy it before you go on.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setOther(undefined)}>
              Back to the page
            </Button>
            <Button onClick={() => window.location.reload()}>Go on with the new account</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SessionContext.Provider>
  );
}

/** What the server says to a question, asked anew after each change and when somebody comes back. */
export function useAnswer<Name extends Reading>(act: Name) {
  const { me, send } = useSession();
  const answer = useSyncExternalStore(
    onAnswer,
    () => answerTo(act),
    () => answerTo(act),
  );
  const round = useSyncExternalStore(onAnswer, roundNow, () => 0);
  const get = useStableCallback((isWanted?: boolean) =>
    askFor(
      act,
      async (name) => {
        try {
          const said = await send(name, null as never);
          if (said.ok) return { data: said.data as never };
          // Nobody is signed in, and the page leads to the door. That is no fault, so it says nothing of one.
          if (said.canceled && !me) return {};
          return { problem: said.message ?? silent };
        } catch {
          return { problem: silent };
        }
      },
      isWanted,
    ),
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: another round asks again
  useEffect(() => {
    void get();
  }, [round, get]);
  return { ...answer, again: () => void get(true) };
}

/**
 * While the bank thinks about a payment, the page looks again every three seconds. Once the bank has answered, it asks
 * for all else as well: what waits for somebody stands in other places too.
 */
export function useUntilAnswered(again: () => void, isUnderWay = false) {
  useInterval(again, isUnderWay ? 3000 : null);
  const was = useRef(isUnderWay);
  useEffect(() => {
    if (was.current && !isUnderWay) refresh();
    was.current = isUnderWay;
  }, [isUnderWay]);
}

/**
 * Changes something. When the server first wants to know that it is still them, it asks and then does it. `action`
 * says what it is about, in words that follow "to": "remove your second step".
 */
export function useChange() {
  const { send } = useSession();
  const protect = useStepUp();
  return useStableCallback(
    async <Name extends Act>(
      act: Name,
      input: InputOf<Name>,
      { action, isQuiet }: { action?: string; isQuiet?: boolean } = {},
    ): Promise<FormResult<DataOf<Name>>> => {
      try {
        return await protect(() => send(act, input), { action });
      } finally {
        // Also after silence: it may have been done all the same.
        if (!isQuiet) refresh();
      }
    },
  );
}
