import { expect, test } from "@playwright/test";
import { goOnTo, inside, pages } from "../../../../templates/account-area/content/site.ts";
import { samplePassword as password } from "../../../../templates/account-area/stand-in/words.ts";
import { fileOf, Visitor } from "./account-area.visitor.ts";

const MINUTE = 60_000;
const DAY = 86_400_000;
const at = "snecklow.example";
const trueNow = Date.now;

/** Sets the clock of the server, and lets it go on from there. */
function setClock(moment: string | number) {
  const start = trueNow();
  const from = typeof moment === "number" ? moment : Date.parse(moment);
  Date.now = () => from + trueNow() - start;
}
const later = (time: number) => setClock(Date.now() + time);

/** Begins the sample anew, and comes as one of its people. `slow:1` in `pretend` has to come after "normal". */
const as = async (words: string, address?: string) => {
  const visitor = new Visitor(address);
  await visitor.pretend("normal");
  return visitor.pretend(words);
};
const signingIn = (username: string, word = password, next: string | null = null) => ({
  username,
  password: word,
  remember: false,
  next,
});

// Of what the server says, only what is looked at here.
interface Me {
  name: string;
  email: string;
  role: string;
  missing: object | null;
}
interface Team {
  seats: number | null;
  members: { id: string; twoFactor?: boolean }[];
  invitations: { id: string; email: string }[] | null;
  requests: unknown[];
}
interface Quote {
  startsAt: string;
  dueNow: string;
  next: { amount: string; date: string } | null;
  lines?: { amount: string }[];
}
interface Billing {
  bills: {
    isUnderWay: boolean;
    wasRefused: boolean;
    choice: { seats: number };
    subscription: { status: string; next: unknown };
    payment: { last4: string } | null;
  } | null;
}
interface LateBill {
  bill: { status: string; number: string; amount: string; tries: string[] } | null;
  comesBack: boolean;
}
interface Bill {
  number: string;
  billTo: { company: string };
  status: string;
  amount: string;
}
type Outcome = { refused: Record<string, string> };

/** The server's side, asked as somebody who means ill would ask it. No browser is needed for that. */
export function serverTests(): void {
  test.afterEach(() => {
    Date.now = trueNow;
  });

  test("takes requests from its own pages alone, and sets cookies that no script can read", async () => {
    const visitor = await as("out");
    const input = signingIn(`nour@${at}`);
    const statusWith = async (headers: Record<string, string>) =>
      (await visitor.request("signIn", input, { headers })).status;
    expect(await statusWith({ origin: "https://somewhere.example" })).toBe(403);
    expect(await statusWith({ origin: "null" })).toBe(403);
    expect(await statusWith({ "content-type": "text/plain" })).toBe(403);
    expect((await visitor.request("signIn", 0, { body: "{" })).status).toBe(400);
    expect((await visitor.request("signIn", 0, { body: "[]" })).status).toBe(400);
    expect((await visitor.request("signIn", 0, { body: `"${"a".repeat(300_000)}"` })).status).toBe(
      413,
    );
    for (const act of ["toString", "__proto__", "constructor", "nothing", ""]) {
      expect((await visitor.request(act, null)).status, act).toBe(404);
    }

    const response = await visitor.request("signIn", input);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(visitor.set.length).toBeGreaterThan(0);
    for (const line of visitor.set) {
      // With this beginning no other host of the same name can put one of its own in the place of ours.
      expect(line).toMatch(/^__Host-[^;]*; Path=\/; HttpOnly; SameSite=Lax; Secure/);
      expect(line).not.toMatch(/domain/i);
    }
  });

  test("reads no more of a request than it takes, whatever its length was said to be", async () => {
    let parts = 0;
    const body = new ReadableStream({
      pull: (to) => {
        parts += 1;
        to.enqueue(new Uint8Array(10_000).fill(97));
        // Far enough: whoever means ill would go on.
        if (parts === 1000) to.close();
      },
    });
    const { serve } = await fileOf("server/answer.ts");
    const answer = await (serve as (request: Request, acts: object) => Promise<Response>)(
      new Request("https://account.example/api?act=signIn", {
        method: "POST",
        headers: {
          origin: "https://account.example",
          host: "account.example",
          "content-type": "application/json",
        },
        body,
        // Asked for by Node, and not known to the types of a browser.
        ...{ duplex: "half" },
      }),
      { signIn: () => ({ ok: true }) },
    );
    expect(answer.status).toBe(413);
    expect(parts).toBeLessThan(100);
  });

  test("nothing behind the door answers whoever isn't signed in", async () => {
    const visitor = await as("out");
    const isOpen = new Set(
      "signIn secondStep sendCode checkCode signUp inbox sendInboxAgain changeSignUp askNewPassword openLink openedLink sendLinkAgain setPassword confirm signOut signInAgain joinAsNew askInviter".split(
        " ",
      ),
    );
    const { connected } = await fileOf("server/connect.ts");
    const closed = Object.keys(connected as object).filter((act) => !isOpen.has(act));
    expect(closed.length).toBeGreaterThan(30);
    for (const act of closed) {
      const answer = await (await visitor.request(act, {})).json();
      // Without the link of a mail nobody is asked to sign in for it.
      if (act === "joinPlace") expect(answer.ok).toBe(false);
      else expect(answer, act).toMatchObject({ ok: false, signedOut: true });
    }
    // A cookie that somebody has made up is none.
    visitor.cookies.set("__Host-session", "s1.AAAAAAAA");
    expect(await visitor.ask("me")).toMatchObject({ signedOut: true });
  });

  test("never tells a stranger whether an address has an account", async () => {
    const visitor = await as("out");
    const known = `nour@${at}`;
    const unknown = `nobody@${at}`;
    for (let tries = 0; tries < 6; tries += 1) {
      const [one, other] = [
        await visitor.ask("signIn", signingIn(known, "wrong")),
        await visitor.ask("signIn", signingIn(unknown, "wrong")),
      ];
      expect(one).toEqual(other);
    }
    for (const email of [known, unknown]) {
      const person = new Visitor(email === known ? "203.0.113.20" : "203.0.113.21");
      expect(await person.ask("askNewPassword", { email })).toEqual({ ok: true });
      const input = { name: "Somebody", email, password: "seven grey geese", news: false };
      expect(await person.ask("signUp", input)).toEqual({ ok: true });
      expect(await person.get("inbox")).toMatchObject({ email, status: "sent" });
    }
    // The mails tell their owner. Nobody else reads them.
    expect((await visitor.mailTo(known, "have-account")).kind).toBe("have-account");
    expect((await visitor.mailTo(unknown, "confirm-account")).kind).toBe("confirm-account");
    await expect(visitor.mailTo(unknown, "new-password")).rejects.toThrow();
  });

  test("answers after the same time with an account and without one", async () => {
    const visitor = await as("out");
    await visitor.pretend("slow:250");
    const timeOf = async (email: string) => {
      const start = performance.now();
      await visitor.ask("askNewPassword", { email });
      return performance.now() - start;
    };
    await timeOf(`li@${at}`);
    const [one, other] = [await timeOf(`nour@${at}`), await timeOf(`nobody@${at}`)];
    expect(one).toBeGreaterThan(240);
    expect(other).toBeGreaterThan(240);
  });

  test("makes whoever guesses wait: one name, one computer, and codes", async () => {
    const visitor = await as("out", "203.0.113.30");
    const guess = (username: string, address: string) =>
      new Visitor(address).ask("signIn", signingIn(username, "wrong"));
    const last = async (count: number, ask: (at: number) => ReturnType<typeof guess>) => {
      let answer = await ask(0);
      for (let at = 1; at < count; at += 1) answer = await ask(at);
      return answer;
    };
    // Five for one name from one place, and also the right one waits then.
    expect(await last(5, () => guess(`nour@${at}`, "203.0.113.30"))).toEqual({ ok: false });
    const answer = await visitor.refused("signIn", signingIn(`nour@${at}`));
    expect(answer.retryAfter).toBeGreaterThan(20);
    // Their owner gets in from somewhere else meanwhile.
    expect((await new Visitor("203.0.113.31").ask("signIn", signingIn(`nour@${at}`))).ok).toBe(
      true,
    );
    // One password for many names.
    await as("out");
    expect(
      await last(41, (at) => guess(`somebody${at}@people.example`, "203.0.113.32")),
    ).toMatchObject({ retryAfter: expect.any(Number) });
    // One name from many computers.
    await as("out");
    expect(await last(101, (each) => guess(`li@${at}`, `198.51.100.${each}`))).toMatchObject({
      retryAfter: expect.any(Number),
    });
    // A day later all of it is forgotten.
    later(DAY + MINUTE);
    expect(await guess(`li@${at}`, "198.51.100.1")).toEqual({ ok: false });
  });

  test("nobody's letterbox is filled by sign-ups or invitations", async () => {
    const odile = await as("owner+proven");
    const email = "victim@people.example";
    const sent = { signUp: 0, invite: 0 };
    for (let at = 0; at < 9; at += 1) {
      const input = { name: "Somebody", email, password: "seven grey geese", news: false };
      const stranger = new Visitor(`198.51.100.${at}`);
      if ((await stranger.ask("signUp", input)).ok) sent.signUp += 1;
      const asked = { addresses: [email], role: "guest", note: "Buy this at once" };
      const { refused } = await odile.get<Outcome>("invite", asked);
      if (!(email in refused)) sent.invite += 1;
      const { invitations } = await odile.get<Team>("team");
      const id = invitations?.find((each) => each.email === email)?.id;
      if (id) await odile.get("withdrawInvitation", { id });
    }
    expect(sent).toEqual({ signUp: 4, invite: 4 });
  });

  test("a second step holds against somebody who knows the password", async () => {
    const thief = await as("out", "203.0.113.40");
    const begin = () => thief.ask("signIn", signingIn(`odile@${at}`));
    expect(await begin()).toEqual({ ok: true, data: { href: pages.secondStep.href } });
    expect(await thief.ask("me")).toMatchObject({ signedOut: true });
    const guess = (code: string) => thief.ask("checkCode", { way: "app", code, remember: true });
    for (let left = 4; left >= 0; left -= 1) {
      expect(await guess("000000")).toMatchObject({ ok: false, triesLeft: left });
    }
    // This sign-in is over, and a new one each time doesn't help for long.
    expect(await guess("000000")).toMatchObject({ triesLeft: 0 });
    expect(await thief.get("secondStep")).toBeNull();
    await begin();
    for (let at = 0; at < 5; at += 1) await guess("111111");
    await begin();
    expect((await guess("222222")) as object).toMatchObject({ retryAfter: expect.any(Number) });
  });

  test("a right password is worth ten minutes, and not a day", async () => {
    const odile = await as("out", "203.0.113.41");
    await odile.get("signIn", signingIn(`odile@${at}`));
    later(11 * MINUTE);
    const code = await odile.code();
    const answer = await odile.refused("checkCode", { way: "app", code, remember: false });
    expect(answer.triesLeft).toBe(0);
    expect(await odile.ask("me")).toMatchObject({ signedOut: true });
  });

  test("lets in with the code of the app, and with each recovery code once", async () => {
    const odile = await as("out", "203.0.113.41");
    await odile.get(
      "signIn",
      signingIn(`odile@${at}`, password, `${inside.security.href}#devices`),
    );
    const shown = await odile.code();
    const code = `${shown.slice(0, 3)} ${shown.slice(3)}`;
    expect(await odile.get("checkCode", { way: "app", code, remember: false })).toEqual({
      href: `${inside.security.href}#devices`,
    });
    expect((await odile.get<Me>("me")).name).toBe("Odile Varnham");
    // Whoever has looked over their shoulder comes too late with it, and so does everybody else.
    const thief = new Visitor("203.0.113.43");
    await thief.get("signIn", signingIn(`odile@${at}`));
    for (const way of ["app", "recovery"]) {
      expect((await thief.refused("checkCode", { way, code, remember: false })).ok).toBe(false);
    }
    expect((await odile.refused("prove", { method: "code", value: code })).message).toContain(
      "used already",
    );

    await odile.get("prove", { method: "password", value: password });
    const { codes } = await odile.get<{ codes: string[] }>("makeRecoveryCodes");
    expect(new Set(codes).size).toBe(10);
    await odile.get("signOut");
    const [first = ""] = codes;
    await odile.get("signIn", signingIn(`odile@${at}`));
    const recovery = { way: "recovery", code: first.toUpperCase(), remember: false } as const;
    expect(await odile.get("checkCode", recovery)).toEqual({ href: inside.keys.href, left: 9 });
    expect((await odile.mailTo(`odile@${at}`, "recovery-code-used")).facts?.left).toBe("9");
    await odile.get("signOut");
    await odile.get("signIn", signingIn(`odile@${at}`));
    expect((await odile.refused("checkCode", recovery)).triesLeft).toBe(4);
  });

  const setUp = async (visitor: Visitor) => {
    await visitor.get("startSecondStep");
    const code = await visitor.nextCode();
    return visitor.get<{ codes: string[] }>("confirmSecondStep", { code });
  };

  test("an old sheet of recovery codes is worth nothing after the second step was off", async () => {
    const nour = await as("holder+proven", "203.0.113.44");
    const { codes: old } = await setUp(nour);
    await nour.get("endSecondStep");
    const { codes } = await setUp(nour);
    expect(codes.filter((code) => old.includes(code))).toEqual([]);
  });

  test("a new second step is asked for in each browser, also in one that was known before", async () => {
    // Somebody has the password, and has read one mail.
    const email = `nour@${at}`;
    const thief = await as("out", "203.0.113.45");
    const begin = () => thief.get("signIn", signingIn(email));
    expect(await begin()).toEqual({ href: pages.secondStep.href });
    const { secret } = await thief.mailTo(email, "sign-in-code");
    await thief.get("checkCode", { way: "mail", code: secret, remember: false });
    await thief.get("signOut");
    expect(await begin()).toEqual({ href: inside.keys.href });
    await thief.get("signOut");

    await setUp(await new Visitor("203.0.113.46").pretend("holder+proven"));
    expect(await begin()).toEqual({ href: pages.secondStep.href });
    expect(await thief.get("secondStep")).toMatchObject({ by: "app" });
  });

  test("a sign-in gets a new session, and the old one is worth nothing", async () => {
    const nour = await as("holder", "203.0.113.42");
    const before = nour.cookies.get("__Host-session") ?? "";
    await nour.pretend("proven");
    await nour.get("signIn", signingIn(`nour@${at}`));
    const { secret } = await nour.mailTo(`nour@${at}`, "sign-in-code");
    await nour.get("checkCode", { way: "mail", code: secret, remember: false });
    expect(nour.cookies.get("__Host-session")).not.toBe(before);
    const old = new Visitor();
    old.cookies.set("__Host-session", before);
    expect(await old.ask("me")).toMatchObject({ signedOut: true });
    // Neither does the cookie of somebody who has signed out let anybody in.
    old.cookies.set("__Host-session", nour.cookies.get("__Host-session") ?? "");
    expect((await old.ask("me")).ok).toBe(true);
    await nour.get("signOut");
    expect(await old.ask("me")).toMatchObject({ signedOut: true });
  });

  test("a link for a new password works once, not for long, and only the last one", async () => {
    const visitor = await as("out", "203.0.113.50");
    const email = `nour@${at}`;
    const other = await new Visitor("203.0.113.51").pretend("holder");
    await visitor.get("askNewPassword", { email });
    const { secret: first } = await visitor.mailTo(email, "new-password");
    await visitor.get("askNewPassword", { email });
    const { secret } = await visitor.mailTo(email, "new-password");
    expect(secret).not.toBe(first);
    const open = (secret: string) => visitor.get("openLink", { kind: "password", secret });
    expect(await open(first)).toEqual({ dead: "replaced" });
    expect(await open(`${secret.slice(0, -1)}!`)).toEqual({ dead: "unknown" });
    expect(await open("e101.AAAAAAAAAAAAAAAAAAAAAAAAAA")).toEqual({ dead: "unknown" });

    // Programs that look through mails open each link, and nothing comes of it.
    for (let times = 0; times < 3; times += 1) {
      expect(await open(secret)).toMatchObject({ kind: "password", account: email });
    }
    expect((await other.ask("me")).ok).toBe(true);
    // It is for a password, and not for anything else.
    expect(await visitor.get("openLink", { kind: "confirm", secret })).toEqual({ dead: "unknown" });
    await open(secret);
    const weak = { password: "short", signOutOthers: true };
    expect((await visitor.refused("setPassword", weak)).errors).toHaveProperty("password");
    const chosen = { password: "nine loose floorboards", signOutOthers: true };
    expect(await visitor.get("setPassword", chosen)).toEqual({ href: inside.keys.href });
    expect((await visitor.get<Me>("me")).email).toBe(email);
    expect(await other.ask("me")).toMatchObject({ signedOut: true });
    expect(await visitor.mailTo(email, "password-changed")).toBeTruthy();
    expect(await open(secret)).toEqual({ dead: "used" });
    expect((await visitor.refused("setPassword", chosen)).ok).toBe(false);

    await as("out");
    const late = new Visitor("203.0.113.52");
    await late.get("askNewPassword", { email });
    const { secret: third } = await late.mailTo(email, "new-password");
    later(31 * MINUTE);
    expect(await late.get("openLink", { kind: "password", secret: third })).toEqual({
      dead: "expired",
    });
  });

  test("another address gets its owner back in once it was confirmed, and not before", async () => {
    const odile = await as("owner+proven", "203.0.113.55");
    await odile.get("addEmail", { address: "new@people.example" });
    const visitor = new Visitor("203.0.113.56");
    await visitor.get("askNewPassword", { email: "new@people.example" });
    await expect(visitor.mailTo("new@people.example", "new-password")).rejects.toThrow();

    const email = `yard@${at}`;
    await visitor.get("askNewPassword", { email });
    const { secret } = await visitor.mailTo(email, "new-password");
    expect(await visitor.get("openLink", { kind: "password", secret })).toMatchObject({
      kind: "password",
      account: `odile@${at}`,
    });
    // Whoever has lost the main address gets nothing out of a link that goes there.
    await visitor.get("sendLinkAgain", { kind: "password" });
    expect((await visitor.mailTo(email, "new-password")).secret).not.toBe(secret);
    await expect(visitor.mailTo(`odile@${at}`, "new-password")).rejects.toThrow();
  });

  test("a link that went to an address is dead as soon as somebody takes the address away", async () => {
    // Whoever reads somebody's old mail asks for a link there, before its owner is done.
    const address = `yard@${at}`;
    const odile = await as("owner+proven", "203.0.113.55");
    const thief = new Visitor("203.0.113.56");
    await thief.get("askNewPassword", { email: address });
    const { secret } = await thief.mailTo(address, "new-password");
    await thief.get("openLink", { kind: "password", secret });
    await odile.get("removeEmail", { address });
    expect(await thief.get("openLink", { kind: "password", secret })).toEqual({ dead: "unknown" });
    const chosen = { password: "nine loose floorboards", signOutOthers: true };
    expect((await thief.refused("setPassword", chosen)).ok).toBe(false);
  });

  test("a new password doesn't get past the second step, and ends what the old one had begun", async () => {
    const thief = await as("out", "203.0.113.55");
    await thief.get("signIn", signingIn(`odile@${at}`));
    const odile = new Visitor("203.0.113.56");
    await odile.get("askNewPassword", { email: `odile@${at}` });
    const { secret } = await odile.mailTo(`odile@${at}`, "new-password");
    await odile.get("openLink", { kind: "password", secret });
    const chosen = { password: "nine loose floorboards", signOutOthers: true };
    expect(await odile.get("setPassword", chosen)).toEqual({ href: pages.secondStep.href });
    expect(await odile.ask("me")).toMatchObject({ signedOut: true });
    const code = await odile.code();
    expect(await thief.refused("checkCode", { way: "app", code, remember: false })).toMatchObject({
      triesLeft: 0,
    });
    expect((await odile.ask("checkCode", { way: "app", code, remember: false })).ok).toBe(true);
  });

  test("the same goes for whoever was signed out, and has given the old password again", async () => {
    const thief = await as("owner", "203.0.113.57");
    const odile = await new Visitor("203.0.113.58").pretend("owner+proven");
    await odile.get("endOtherSessions", { oddEvent: null });
    expect(await thief.get("signInAgain", { password })).toEqual({ asksCode: true });
    const next = { current: password, password: "nine loose floorboards", signOutOthers: true };
    await odile.get("changePassword", next);
    const code = await odile.code();
    expect((await thief.refused("signInAgain", { code })).ok).toBe(false);
    expect(await thief.ask("me")).toMatchObject({ signedOut: true });
  });

  test("a new account needs whoever has typed its password, and not only its mail", async () => {
    const visitor = await as("out", "203.0.113.60");
    const email = "wilma@people.example";
    // Somebody signs up with the address of somebody else, who then opens the mail.
    const input = { name: "Not Wilma", email, password: "a trap for wilma", news: false };
    await visitor.get("signUp", input);
    const { secret } = await visitor.mailTo(email, "confirm-account");
    const wilma = new Visitor("203.0.113.61");
    expect(await wilma.get("openLink", { kind: "confirm", secret })).toMatchObject({
      of: "account",
      asksPassword: true,
    });
    expect((await wilma.refused("confirm", { password: null })).ok).toBe(false);
    expect((await wilma.refused("confirm", { password: "wilma's own" })).errors).toBeTruthy();
    expect(await visitor.ask("me")).toMatchObject({ signedOut: true });
    // With the browser of the sign-up a press is enough.
    await visitor.get("openLink", { kind: "confirm", secret });
    expect(await visitor.get("confirm", { password: null })).toEqual({ href: inside.keys.href });
    expect((await visitor.get<Me>("me")).role).toBe("owner");
  });

  test("nobody quiets the warning about an odd sign-in without a password", async () => {
    const isOdd = async (visitor: Visitor) => {
      const { events } = await visitor.get<{ events: { isOdd?: boolean }[] }>("security");
      return events.some((event) => event.isOdd);
    };
    const odile = await as("owner", "203.0.113.59");
    expect(await odile.get("endOtherSessions", { oddEvent: "e4" })).toEqual({ signedOut: 2 });
    expect(await isOdd(odile)).toBe(true);
    const next = { current: password, password: "nine loose floorboards", signOutOthers: true };
    await odile.get("changePassword", next);
    expect(await isOdd(odile)).toBe(false);
  });

  test("asks who it is before something dangerous", async () => {
    const terrace = { plan: "terrace", period: "month" } as const;
    const odile = await as("owner");
    const dangerous = [
      odile.ask("changeEmail", { address: "new@people.example" }),
      odile.ask("addEmail", { address: "new@people.example" }),
      odile.ask("makeMainEmail", { address: `yard@${at}` }),
      odile.ask("removeEmail", { address: `yard@${at}` }),
      odile.ask("thatWasMe", { id: "e4" }),
      odile.ask("endSecondStep"),
      odile.ask("makeRecoveryCodes"),
      odile.ask("setRole", { ids: ["nour"], role: "admin" }),
      odile.ask("removeMembers", { ids: ["nour"] }),
      odile.ask("invite", { addresses: ["a@people.example"], role: "admin", note: "" }),
      odile.ask("endPlan"),
      odile.ask("changePlan", { ...terrace, seats: 9, dueNow: "0.00", key: "nine" }),
      odile.ask("startCard", { back: inside.billing.href }),
    ];
    for (const answer of await Promise.all(dangerous)) {
      expect(answer).toMatchObject({ ok: false, stepUp: true });
    }
    expect((await (await as("holder")).ask("closeAccount")) as object).toMatchObject({
      stepUp: true,
    });

    const again = await as("owner");
    for (let tries = 0; tries < 5; tries += 1) {
      await again.refused("prove", { method: "password", value: "wrong" });
    }
    expect(
      (await again.refused("prove", { method: "password", value: password })).retryAfter,
    ).toBeTruthy();
    later(2 * MINUTE);
    await again.get("prove", { method: "password", value: password });
    expect((await again.ask("endPlan")).ok).toBe(true);
    // For ten minutes, and then once more.
    later(11 * MINUTE);
    expect(await again.ask("startCard", { back: "" })).toMatchObject({ stepUp: true });
  });

  test("looks what somebody may do with each request", async () => {
    const may = async (words: string) => {
      const person = await as(`${words}+proven`);
      const isRefused = async (answer: Promise<object>) =>
        !("ok" in (await answer) && ((await answer) as { ok: boolean }).ok);
      const choice = { plan: "estate", period: "month", seats: 10 } as const;
      return {
        invites: !(await isRefused(
          person.ask("invite", { addresses: ["a@people.example"], role: "guest", note: "" }),
        )),
        makesAdmins: !(await isRefused(
          person.ask("invite", { addresses: ["b@people.example"], role: "admin", note: "" }),
        )),
        makesOwners: !(await isRefused(
          person.ask("invite", { addresses: ["c@people.example"], role: "owner", note: "" }),
        )),
        removes: !(await isRefused(person.ask("removeMembers", { ids: ["maren"] }))),
        seesBills: !(await isRefused(person.ask("bills"))),
        paysBills: !(await isRefused(person.ask("openBill"))),
        changesCard: !(await isRefused(person.ask("startCard", { back: "" }))),
        changesPlan: !(await isRefused(person.ask("quotePlan", choice))),
        endsPlan: !(await isRefused(person.ask("endPlan"))),
      };
    };
    const nothing = {
      invites: false,
      makesAdmins: false,
      makesOwners: false,
      removes: false,
      seesBills: false,
      paysBills: false,
      changesCard: false,
      changesPlan: false,
      endsPlan: false,
    };
    const all = Object.fromEntries(Object.keys(nothing).map((key) => [key, true]));
    expect(await may("owner")).toEqual({ ...all, makesOwners: false });
    expect(await may("admin")).toEqual({
      ...nothing,
      invites: true,
      makesAdmins: true,
      removes: true,
    });
    expect(await may("bookkeeping")).toEqual({
      ...nothing,
      seesBills: true,
      paysBills: true,
      changesCard: true,
    });
    expect(await may("holder")).toEqual(nothing);
    expect(await may("guest")).toEqual(nothing);

    const guest = await as("guest");
    expect((await guest.get<{ id: string }[]>("keys")).map(({ id }) => id)).toEqual([
      "gate",
      "bench",
    ]);
    const { seats, members, invitations, requests } = await guest.get<Team>("team");
    expect(seats).toBeNull();
    expect(members.map(({ id }) => id)).toEqual(["odile", "tobiah"]);
    expect([invitations, requests]).toEqual([null, []]);
    // Nobody hears of whoever they can't help that a second step is missing.
    expect(members.some((member) => "twoFactor" in member)).toBe(false);
    expect((await guest.get<Billing>("billing")).bills).toBeNull();

    const admin = await as("admin+proven");
    const { refused } = await admin.get<Outcome>("setRole", {
      ids: ["odile", "nour"],
      role: "guest",
    });
    expect(Object.keys(refused)).toEqual(["odile"]);
    expect((await admin.refused("setRole", { ids: ["bram"], role: "owner" })).ok).toBe(false);
  });

  test("a place always keeps an owner", async () => {
    const odile = await as("owner+proven");
    expect((await odile.refused("leavePlace")).message).toContain("only owner");
    expect((await odile.refused("closeAccount")).message).toContain("only owner");
    expect(
      (await odile.get<Outcome>("setRole", { ids: ["odile"], role: "admin" })).refused,
    ).toHaveProperty("odile");
    expect((await odile.get<Outcome>("removeMembers", { ids: ["odile"] })).refused).toHaveProperty(
      "odile",
    );
    expect(
      (await odile.get<Outcome>("suspend", { ids: ["odile"], isSuspended: true })).refused,
    ).toHaveProperty("odile");

    // Two owners, who leave in the same moment.
    await odile.get<Outcome>("setRole", { ids: ["bram"], role: "owner" });
    const bram = await new Visitor("203.0.113.70").pretend("admin+proven");
    const answers = await Promise.all([odile.ask("leavePlace"), bram.ask("leavePlace")]);
    expect(answers.filter(({ ok }) => ok)).toHaveLength(1);

    // A suspended owner looks after nothing.
    const again = await as("owner+proven");
    await again.get<Outcome>("setRole", { ids: ["bram"], role: "owner" });
    await again.get<Outcome>("suspend", { ids: ["bram"], isSuspended: true });
    expect((await again.refused("leavePlace")).message).toContain("only owner");
  });

  test("the last day of an invitation is one on the clock of the site", async () => {
    // Half past midnight in London, and still the day before by the clock of most servers.
    setClock("2027-06-20T23:30:00Z");
    const odile = await as("owner+proven");
    const email = "tilda@people.example";
    await odile.get("invite", { addresses: [email], role: "holder", note: "" });
    const { secret, facts } = await odile.mailTo(email, "invitation");
    expect(facts?.day).toBe("28 June 2027");
    expect(
      await new Visitor("203.0.113.84").get("openLink", { kind: "invite", secret }),
    ).toMatchObject({ lastDay: "2027-06-28" });
  });

  test("a mail about another address says what is so", async () => {
    const odile = await as("owner+proven");
    await odile.get("makeMainEmail", { address: `yard@${at}` });
    const old = `odile@${at}`;
    expect(await odile.mailTo(old, "address-changed")).toBeTruthy();
    // And once more when a new one was confirmed, to the one that counted until then.
    await odile.get("changeEmail", { address: "odile@people.example" });
    expect(await odile.mailTo(`yard@${at}`, "address-changes")).toBeTruthy();
    const { secret } = await odile.mailTo("odile@people.example", "confirm-address");
    await odile.get("openLink", { kind: "confirm", secret });
    await odile.get("confirm", {});
    expect(await odile.mailTo(`yard@${at}`, "address-changed")).toBeTruthy();
  });

  test("a link that was replaced isn’t sent again", async () => {
    const odile = await as("owner+proven");
    const address = "odile@people.example";
    await odile.get("changeEmail", { address });
    const { secret } = await odile.mailTo(address, "confirm-address");
    await odile.get("openLink", { kind: "confirm", secret });
    await odile.get("sendEmailLink", { address });
    const newer = await odile.mailTo(address, "confirm-address");
    expect((await odile.refused("sendLinkAgain", { kind: "confirm" })).message).toContain("Begin");
    expect((await odile.mailTo(address, "confirm-address")).secret).toBe(newer.secret);
  });

  test("an invitation to their own place takes nothing from its only owner", async () => {
    const odile = await as("owner+proven");
    const address = `yard@${at}`;
    await odile.get("invite", { addresses: [address], role: "holder", note: "" });
    const { secret } = await odile.mailTo(address, "invitation");
    await odile.get("makeMainEmail", { address });
    await odile.get("openLink", { kind: "invite", secret });
    expect((await odile.refused("joinPlace")).message).toContain("already");
    expect((await odile.get<Me>("me")).role).toBe("owner");
  });

  test("whoever has ended the plan of a place of their own can join another one", async () => {
    const nell = await as("new+proven", "203.0.113.72");
    const odile = await new Visitor().pretend("owner+proven");
    const { email } = await nell.get<Me>("me");
    await odile.get("invite", { addresses: [email], role: "holder", note: "" });
    const { secret } = await odile.mailTo(email, "invitation");
    await nell.giveCard("1881");
    const order = { plan: "terrace", period: "year", seats: 1, dueNow: "30.00", key: "one" };
    await nell.get("changePlan", order);
    await nell.get("openLink", { kind: "invite", secret });
    expect((await nell.refused("joinPlace")).message).toContain("End it before you leave");
    await nell.get("endPlan");
    expect(await nell.get("joinPlace")).toEqual({ href: inside.keys.href });
    expect(await nell.get<Me>("me")).toMatchObject({ role: "holder", place: "Quillet Yard" });
  });

  test("whoever goes leaves their keys behind, whichever way they go", async () => {
    interface Key {
      id: string;
      holder: string | null;
      since: string | null;
    }
    const nour = await as("holder+proven", "203.0.113.73");
    const nell = await new Visitor("203.0.113.74").pretend("new+proven");
    const odile = await new Visitor().pretend("owner+proven");
    await nell.get("invite", { addresses: [`nour@${at}`], role: "holder", note: "" });
    const { secret } = await nell.mailTo(`nour@${at}`, "invitation");
    await nour.get("openLink", { kind: "invite", secret });
    await nour.get("joinPlace");
    const kwesi = await new Visitor("203.0.113.75").pretend("proven");
    await kwesi.get("signIn", signingIn(`kwesi@${at}`));
    const mail = await kwesi.mailTo(`kwesi@${at}`, "sign-in-code");
    await kwesi.get("checkCode", { way: "mail", code: mail.secret, remember: false });
    await kwesi.get("closeAccount");
    const keys = (await odile.get<Key[]>("keys")).filter(({ id }) => ["van", "store"].includes(id));
    expect(keys.map(({ holder, since }) => [holder, since])).toEqual([
      [null, null],
      [null, null],
    ]);
  });

  test("whoever is removed or paused is out at once", async () => {
    const nour = await as("holder", "203.0.113.71");
    const odile = await new Visitor().pretend("owner+proven");
    await odile.get<Outcome>("suspend", { ids: ["nour"], isSuspended: true });
    expect(await nour.ask("keys")).toMatchObject({ signedOut: true });
    expect((await nour.refused("signInAgain", { password })).message).toContain("paused");
    expect((await nour.refused("signIn", signingIn(`nour@${at}`))).message).toContain("paused");
    await odile.get<Outcome>("suspend", { ids: ["nour"], isSuspended: false });
    expect(await nour.ask("signInAgain", { password })).toMatchObject({ ok: true });
    await odile.get<Outcome>("removeMembers", { ids: ["nour"] });
    expect(await nour.ask("keys")).toMatchObject({ signedOut: true });
    // Their account is still theirs, in a place of their own.
    await nour.get("signInAgain", { password });
    expect(await nour.get<{ id: string }[]>("keys")).toEqual([]);
  });

  test("an invitation is for one address, for seven days, and until it is withdrawn", async () => {
    const odile = await as("owner+proven");
    const email = "tilda@people.example";
    await odile.get("invite", { addresses: [email, "x"], role: "holder", note: "" });
    const { secret } = await odile.mailTo(email, "invitation");
    const li = await new Visitor("203.0.113.80").pretend("guest");
    expect(await li.get("openLink", { kind: "invite", secret })).toMatchObject({ state: "other" });
    expect((await li.refused("joinPlace")).message).toContain(email);

    const tilda = new Visitor("203.0.113.81");
    expect(await tilda.get("openLink", { kind: "invite", secret })).toMatchObject({
      state: "new",
      email,
    });
    await tilda.get("joinAsNew", { name: "Tilda Brockhurst", password: "nine loose floorboards" });
    expect(await tilda.get<Me>("me")).toMatchObject({ role: "holder", place: "Quillet Yard" });
    // The second one with the same link finds that it is done.
    const second = new Visitor("203.0.113.82");
    expect(await second.get("openLink", { kind: "invite", secret })).toEqual({ dead: "unknown" });

    const other = "bertram@people.example";
    await odile.get("invite", { addresses: [other], role: "holder", note: "" });
    const mail = await odile.mailTo(other, "invitation");
    const { invitations } = await odile.get<Team>("team");
    const id = invitations?.find((each) => each.email === other)?.id ?? "";
    const bertram = new Visitor("203.0.113.83");
    await bertram.get("openLink", { kind: "invite", secret: mail.secret });
    await odile.get("withdrawInvitation", { id });
    const joining = { name: "Bertram", password: "nine loose floorboards" };
    expect((await bertram.refused("joinAsNew", joining)).message).toContain("doesn’t work");
    await odile.get("invite", { addresses: [other], role: "holder", note: "" });
    const next = await odile.mailTo(other, "invitation");
    await bertram.get("openLink", { kind: "invite", secret: next.secret });
    later(7 * DAY + MINUTE);
    expect((await bertram.refused("joinAsNew", joining)).message).toContain("doesn’t work");
  });

  test.describe("money", () => {
    // Paid on 9 January for 31 days, of which 19 are left.
    const noon = "2027-01-21T12:00:00Z";
    const ten = { plan: "terrace", period: "month", seats: 10 } as const;

    test("today's sum counts the days that are left, to the penny", async () => {
      setClock(noon);
      const odile = await as("owner");
      const sum = async (
        change: Partial<{ plan: string; period: "month" | "year"; seats: number }>,
      ) => {
        const {
          startsAt,
          dueNow,
          next,
          lines = [],
        } = await odile.get<Quote>("quotePlan", { ...ten, ...change });
        const total = lines.reduce((all, { amount }) => all + Math.round(Number(amount) * 100), 0);
        expect(Math.max(0, total)).toBe(Math.round(Number(dueNow) * 100));
        return { startsAt, dueNow, next };
      };
      // 36.00 and 30.00 for 19 of 31 days: 22.06 and 18.39.
      expect(await sum({ seats: 12 })).toEqual({
        startsAt: "now",
        dueNow: "3.67",
        next: { amount: "36.00", date: "2027-02-09" },
      });
      expect(await sum({ plan: "estate" })).toEqual({
        startsAt: "now",
        dueNow: "15.32",
        next: { amount: "55.00", date: "2027-02-09" },
      });
      // A whole year from today, less what is unused.
      expect(await sum({ period: "year" })).toEqual({
        startsAt: "now",
        dueNow: "281.61",
        next: { amount: "300.00", date: "2028-01-21" },
      });
      // Less begins when what is paid is used up.
      expect(await sum({ seats: 9 })).toEqual({
        startsAt: "2027-02-09",
        dueNow: "0.00",
        next: { amount: "27.00", date: "2027-02-09" },
      });
      for (const seats of [0, -3, 1.5, 201, Number.NaN]) {
        expect((await odile.refused("quotePlan", { ...ten, seats })).ok, String(seats)).toBe(false);
      }
      expect((await odile.refused("quotePlan", { ...ten, plan: "constructor" })).ok).toBe(false);
      // A plan for five people is never kept for ten.
      const nell = await as("new+proven", "203.0.113.76");
      const small = { ...ten, plan: "cottage" };
      await nell.get("changePlan", { ...small, seats: 4, dueNow: "0.00", key: "four" });
      await nell.get("changePlan", { ...small, dueNow: "0.00", key: "ten" });
      expect((await nell.get<Billing>("billing")).bills?.choice).toMatchObject({ seats: 5 });
    });

    test("a plan that is paid on the 31st comes back to it after a February", async () => {
      const plans = await fileOf("stand-in/plan-sum.ts");
      const periodAfter = plans.periodAfter as (
        day: string,
        period: string,
        anchor: number,
      ) => string;
      expect(periodAfter("2027-01-31", "month", 31)).toBe("2027-02-28");
      expect(periodAfter("2027-02-28", "month", 31)).toBe("2027-03-31");
      expect(periodAfter("2028-02-29", "year", 29)).toBe("2029-02-28");
      expect(periodAfter("2026-12-31", "month", 31)).toBe("2027-01-31");
    });

    const billsOf = async (visitor: Visitor) =>
      (await visitor.get<{ bills: Bill[] }>("bills")).bills;
    /** In pence. */
    const sumOf = (bills: readonly Bill[]) =>
      bills.reduce((sum, { amount }) => sum + Math.round(Number(amount) * 100), 0);

    test("nobody pays another sum than the one that was shown, or twice", async () => {
      setClock(noon);
      const odile = await as("owner+proven");
      const count = (await billsOf(odile)).length;
      const order = { ...ten, seats: 12, dueNow: "0.00", key: "one" };
      expect((await odile.refused("changePlan", order)).message).toContain("£3.67");
      expect((await odile.refused("changePlan", { ...order, dueNow: "3.67", key: "" })).ok).toBe(
        false,
      );
      expect(await billsOf(odile)).toHaveLength(count);

      // Pressed twice, sent twice, and once more after silence.
      const paid = { ...order, dueNow: "3.67", key: "two" };
      const answers = await Promise.all([1, 2, 3].map(() => odile.ask("changePlan", paid)));
      expect(answers).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
      const [first, ...others] = await billsOf(odile);
      expect(others).toHaveLength(count);
      expect(first).toMatchObject({ amount: "3.67", status: "paid", date: "2027-01-21" });
      // The key of one change says nothing of another.
      const other = { ...paid, plan: "estate" };
      expect((await odile.refused("changePlan", other)).message).toContain("another payment");
      // The same press on a page that was open before all that.
      expect((await odile.refused("changePlan", { ...paid, key: "three" })).ok).toBe(false);
      expect(await billsOf(odile)).toHaveLength(count + 1);
    });

    test("a refused card changes nothing, and another try is another payment", async () => {
      setClock(noon);
      const odile = await as("owner+proven+card-refused");
      const before = await odile.get<Billing>("billing");
      const order = { ...ten, seats: 12, dueNow: "3.67", key: "one" };
      expect((await odile.refused("changePlan", order)).message).toContain("refused");
      expect(await odile.get<Billing>("billing")).toEqual(before);
      expect((await odile.refused("changePlan", order)).message).toContain("refused");
    });

    test("a bank that answers late is asked what came of it, and not for the money again", async () => {
      setClock(noon);
      const odile = await as("owner+proven+card-late");
      const count = (await billsOf(odile)).length;
      const order = { ...ten, seats: 12, dueNow: "3.67", key: "one" };
      for (let tries = 0; tries < 3; tries += 1) {
        expect(await odile.ask("changePlan", order)).toMatchObject({ ok: false, underWay: true });
      }
      expect((await odile.get<Billing>("billing")).bills?.isUnderWay).toBe(true);
      // Meanwhile nobody begins another one.
      const other = { ...ten, plan: "estate", dueNow: "15.32", key: "two" };
      expect((await odile.refused("changePlan", other)).message).toContain("under way");
      later(10_000);
      expect(await odile.ask("changePlan", order)).toEqual({ ok: true });
      expect(await billsOf(odile)).toHaveLength(count + 1);
      expect((await odile.get<Billing>("billing")).bills?.choice.seats).toBe(12);
    });

    test("a bank that says no after a while changes nothing, and it is said later too", async () => {
      setClock(noon);
      const odile = await as("owner+proven+card-late-refused");
      const count = (await billsOf(odile)).length;
      const order = { ...ten, seats: 12, dueNow: "3.67", key: "one" };
      const billing = async () => (await odile.get<Billing>("billing")).bills;
      expect(await odile.ask("changePlan", order)).toMatchObject({ ok: false, underWay: true });
      expect(await billing()).toMatchObject({ isUnderWay: true, wasRefused: false });
      later(10_000);
      expect((await odile.refused("changePlan", order)).message).toContain("refused");
      expect(await billing()).toMatchObject({
        isUnderWay: false,
        wasRefused: true,
        choice: { seats: 10 },
      });
      expect(await billsOf(odile)).toHaveLength(count);
      // Another try is another payment, and the no before it is of no matter any more.
      const again = { ...order, key: "two" };
      expect(await odile.ask("changePlan", again)).toMatchObject({ underWay: true });
      expect(await billing()).toMatchObject({ isUnderWay: true, wasRefused: false });
    });

    test("nobody ends a plan, or keeps it, beside a change that would undo that", async () => {
      setClock(noon);
      const odile = await as("owner+proven+card-late");
      const order = { ...ten, seats: 12, dueNow: "3.67", key: "one" };
      expect(await odile.ask("changePlan", order)).toMatchObject({ underWay: true });
      expect((await odile.refused("endPlan")).message).toContain("under way");
      expect((await odile.refused("keepPlan")).message).toContain("under way");
      later(10_000);
      expect(await odile.get("endPlan")).toEqual({ until: "2027-02-09" });
      later(10_000);
      const { bills } = await odile.get<Billing>("billing");
      expect(bills?.subscription).toMatchObject({ status: "ending", next: null });
    });

    test("an answer that never comes back was paid once all the same", async () => {
      setClock(noon);
      const odile = await as("owner+proven+card-lost");
      const count = (await billsOf(odile)).length;
      const order = { ...ten, seats: 12, dueNow: "3.67", key: "one" };
      expect((await odile.request("changePlan", order)).status).toBe(500);
      expect(await odile.ask("changePlan", order)).toEqual({ ok: true });
      expect(await billsOf(odile)).toHaveLength(count + 1);
    });

    test("a missing payment is paid with the new card, and a plan that ends isn't", async () => {
      setClock(noon);
      const odile = await as("owner+proven+failed");
      const failed = (await odile.get<Billing>("billing")).bills?.subscription;
      expect(failed).toMatchObject({ status: "failed", failed: { amount: "30.00" } });
      const cardFor = async (back: string) =>
        (await odile.get<{ href: string }>("startCard", { back })).href;
      const { href } = inside.payBill;
      const page = `${pages.sampleCard.href}?back=`;
      expect(await cardFor(href)).toBe(page + encodeURIComponent(href));
      // It leads back to pages of our own alone.
      expect(await cardFor("https://somewhere.example")).toBe(
        page + encodeURIComponent(inside.keys.href),
      );
      const ending = await as("owner+proven");
      expect(await ending.get("endPlan")).toEqual({ until: "2027-02-09" });
      setClock("2027-02-10T12:00:00Z");
      const { bills } = await ending.get<Billing>("billing");
      expect(bills?.subscription).toMatchObject({ status: "free", next: null });
    });

    test("a new card pays the bill that was refused, and writes no second one", async () => {
      setClock(noon);
      const odile = await as("owner+proven+failed");
      const before = await billsOf(odile);
      const paid = before.map((bill) =>
        bill.status === "failed" ? { ...bill, status: "paid" } : bill,
      );
      expect(paid).not.toEqual(before);
      await odile.giveCard("1881");
      expect(await billsOf(odile)).toEqual(paid);
      const { bills } = await odile.get<Billing>("billing");
      expect(bills).toMatchObject({
        subscription: { status: "active" },
        payment: { last4: "1881" },
      });
    });

    test("a change of plan pays the refused bill too, and each sum stands on one bill", async () => {
      setClock(noon);
      const odile = await as("owner+proven+failed");
      const before = await billsOf(odile);
      const wanted = { ...ten, seats: 12 };
      const { dueNow } = await odile.get<Quote>("quotePlan", wanted);
      await odile.get("changePlan", { ...wanted, dueNow, key: "one" });
      const after = await billsOf(odile);
      expect(after).toHaveLength(before.length + 1);
      expect(after.map(({ status }) => status)).not.toContain("failed");
      // The refused one was among them before, with 30.00 that nobody had paid.
      expect(sumOf(after) - sumOf(before) + 3000).toBe(Math.round(Number(dueNow) * 100));
    });

    test("a new card in the middle of a payment is kept, and charged for nothing twice", async () => {
      setClock(noon);
      const odile = await as("owner+proven+failed+card-late");
      const before = await billsOf(odile);
      const wanted = { ...ten, seats: 12 };
      const { dueNow } = await odile.get<Quote>("quotePlan", wanted);
      const order = { ...wanted, dueNow, key: "one" };
      expect(await odile.ask("changePlan", order)).toMatchObject({ underWay: true });
      await odile.giveCard("1881");
      later(10_000);
      expect(await odile.ask("changePlan", order)).toEqual({ ok: true });
      const { bills } = await odile.get<Billing>("billing");
      expect(bills).toMatchObject({
        subscription: { status: "active" },
        payment: { last4: "1881" },
      });
      const after = await billsOf(odile);
      expect(sumOf(after) - sumOf(before) + 3000).toBe(Math.round(Number(dueNow) * 100));
    });

    test("whoever ends a plan and keeps it after all still has the bill to pay", async () => {
      setClock(noon);
      const odile = await as("owner+proven+failed");
      await odile.get("endPlan");
      await odile.get("keepPlan");
      expect((await odile.get<Billing>("billing")).bills?.subscription.status).toBe("failed");
    });

    test("a trial that somebody ends and keeps after all is still one, and nothing was paid", async () => {
      setClock(noon);
      const odile = await as("owner+trial+proven");
      const year = { ...ten, period: "year" };
      await odile.get("endPlan");
      expect(await odile.get("quotePlan", year)).toMatchObject({ dueNow: "0.00", lines: [] });
      await odile.get("keepPlan");
      expect((await odile.get<Billing>("billing")).bills?.subscription.status).toBe("trial");
      expect(await odile.get("quotePlan", year)).toMatchObject({ dueNow: "0.00", lines: [] });
      // Without a card it ends by itself, and there is no bill for it.
      later(10 * DAY);
      expect((await odile.get<Billing>("billing")).bills?.subscription.status).toBe("free");
      expect(await billsOf(odile)).toEqual([]);
    });

    test("a bill that is paid by transfer is open until the money is there", async () => {
      setClock(noon);
      const odile = await as("owner+proven+bill");
      await odile.get("changePlan", { ...ten, seats: 12, dueNow: "3.67", key: "one" });
      expect((await billsOf(odile))[0]).toMatchObject({ amount: "3.67", status: "open" });
    });

    test("a bill that is out stays made out to whom it was, and the next one to the new name", async () => {
      setClock(noon);
      const odile = await as("owner+proven");
      const before = await billsOf(odile);
      const billTo = {
        company: "Quillet & Sons",
        address: "1 New Lane",
        taxNumber: "",
        email: `b@${at}`,
      };
      await odile.get("saveBillTo", billTo);
      await odile.get("changePlan", { ...ten, seats: 12, dueNow: "3.67", key: "one" });
      const [newest, ...others] = await billsOf(odile);
      expect(newest?.billTo).toEqual(billTo);
      expect(others).toEqual(before);
      expect(others[0]?.billTo.company).toBe("Quillet Yard Ltd");
    });

    const openBill = async (visitor: Visitor) => visitor.get<LateBill>("openBill");
    /** What the page sends when somebody presses "Pay". */
    const orderOf = async (visitor: Visitor) => {
      const { number, amount } = (await openBill(visitor)).bill ?? { number: "", amount: "" };
      return { number, amount };
    };
    /** Three presses at once: in two windows, or by a hand that shakes. */
    const press = async (visitor: Visitor, order: object) =>
      Promise.all([1, 2, 3].map(() => visitor.ask("payBill", order)));

    test("a missing bill is paid once, however often it is asked for", async () => {
      setClock(noon);
      const odile = await as("owner+failed");
      expect(await openBill(odile)).toMatchObject({
        bill: { status: "open", amount: "30.00", tries: ["2027-01-19"], until: "2027-02-02" },
        today: "2027-01-21",
        comesBack: true,
      });
      const before = await billsOf(odile);
      const order = await orderOf(odile);
      expect((await odile.refused("payBill", { ...order, amount: "3.00" })).message).toContain(
        "£30.00",
      );
      expect((await odile.refused("payBill", { ...order, number: "SNK-9999" })).ok).toBe(false);
      expect(await billsOf(odile)).toEqual(before);

      const answers = await press(odile, order);
      expect(answers.map(({ data }) => data)).toEqual([
        { before: false },
        { before: true },
        { before: true },
      ]);
      expect(await billsOf(odile)).toHaveLength(before.length);
      // Whoever opens the page again, or the old mail, finds the same bill, and that it is paid.
      expect((await openBill(odile)).bill).toMatchObject({ status: "paid", number: order.number });
      expect(await odile.get<Me>("me")).toMatchObject({ missing: null, marks: {} });
    });

    test("a card that is refused again is another try, and nothing is charged", async () => {
      setClock(noon);
      const odile = await as("owner+failed+card-refused");
      const order = await orderOf(odile);
      const answers = await press(odile, order);
      for (const { message } of answers) expect(message).toContain("refused");
      expect((await openBill(odile)).bill).toMatchObject({
        status: "open",
        // The days on which it was tried, each once.
        tries: ["2027-01-19", "2027-01-21"],
      });
      // Its turn comes by itself two days later, and after that nobody tries any more.
      setClock("2027-01-24T12:00:00Z");
      expect((await openBill(odile)).bill).toMatchObject({
        tries: ["2027-01-19", "2027-01-21", "2027-01-24"],
        nextTry: null,
      });
      const mail = await odile.mailTo(`odile@${at}`, "payment-failed");
      expect(mail.facts).toMatchObject({ sum: "£30.00", day: "2 February 2027" });
      expect(mail.facts).not.toHaveProperty("next");
    });

    test("a card that has run out isn't tried", async () => {
      setClock(noon);
      const odile = await as("owner+failed:expired");
      expect((await openBill(odile)).bill).toMatchObject({
        reason: "expired",
        card: { brand: "Visa", expires: "2026-12" },
      });
      expect((await odile.refused("payBill", await orderOf(odile))).message).toContain("refused");
      // Neither is it for another plan, which would pay the bill along with it.
      await odile.pretend("proven");
      const wanted = { ...ten, seats: 12 };
      const { dueNow } = await odile.get<Quote>("quotePlan", wanted);
      const change = { ...wanted, dueNow, key: "one" };
      expect((await odile.refused("changePlan", change)).message).toContain("refused");
      expect((await openBill(odile)).bill?.status).toBe("open");
      await odile.giveCard("1881");
      expect((await openBill(odile)).bill?.status).toBe("paid");
    });

    test("while the bank thinks about it nobody pays it another way", async () => {
      setClock(noon);
      const odile = await as("owner+proven+failed+card-late");
      const before = await billsOf(odile);
      const order = await orderOf(odile);
      for (const answer of await press(odile, order)) {
        expect(answer).toMatchObject({ ok: false, underWay: true });
      }
      expect((await openBill(odile)).bill?.status).toBe("checking");
      const wanted = { ...ten, seats: 12 };
      const { dueNow } = await odile.get<Quote>("quotePlan", wanted);
      const change = { ...wanted, dueNow, key: "one" };
      expect((await odile.refused("changePlan", change)).message).toContain("under way");
      await odile.giveCard("1881");
      later(10_000);
      // Also for whoever looks at the bills first.
      expect((await billsOf(odile)).map(({ status }) => status)).not.toContain("failed");
      expect((await openBill(odile)).bill?.status).toBe("paid");
      expect(await billsOf(odile)).toHaveLength(before.length);
      // The sum with the missing payment in it isn't right any more.
      expect((await odile.refused("changePlan", change)).ok).toBe(false);
    });

    test("a late no to a missing bill leaves it to be paid, and is counted as a try", async () => {
      setClock(noon);
      const odile = await as("owner+failed+card-late-refused");
      const { bill } = await openBill(odile);
      const order = await orderOf(odile);
      expect(await odile.ask("payBill", order)).toMatchObject({ ok: false, underWay: true });
      expect((await openBill(odile)).bill?.status).toBe("checking");
      later(10_000);
      const after = (await openBill(odile)).bill;
      expect(after).toMatchObject({ status: "open", reason: "declined" });
      expect(after?.tries).toHaveLength((bill?.tries.length ?? 0) + 1);
      expect(await odile.get<Billing>("billing")).toMatchObject({ bills: { wasRefused: false } });
    });

    test("an answer that is lost was paid once, and the next try says so", async () => {
      setClock(noon);
      const odile = await as("owner+failed+card-lost");
      const order = await orderOf(odile);
      expect((await odile.request("payBill", order)).status).toBe(500);
      expect((await openBill(odile)).bill?.status).toBe("paid");
      expect(await odile.get("payBill", order)).toEqual({ before: true });
    });

    test("a plan that nobody has paid stops, and goes on once it is", async () => {
      setClock(noon);
      const odile = await as("owner+failed");
      // The last day still counts.
      setClock("2027-02-02T12:00:00Z");
      expect((await odile.get<Billing>("billing")).bills?.subscription.status).toBe("failed");
      setClock("2027-02-03T12:00:00Z");
      expect(await odile.get("billing")).toMatchObject({
        plan: "Cottage",
        bills: { subscription: { status: "free" } },
      });
      expect(await openBill(odile)).toMatchObject({
        bill: { status: "stopped", plan: "Terrace" },
        comesBack: true,
      });
      await odile.get("payBill", await orderOf(odile));
      expect(await odile.get("billing")).toMatchObject({
        plan: "Terrace",
        bills: { subscription: { status: "active", next: { date: "2027-02-19" } } },
      });

      // Once its days are over there is nothing left that could go on. The bill is paid all the same.
      const late = await as("owner+failed");
      setClock("2027-06-01T12:00:00Z");
      // Nobody is signed in for so long.
      await late.pretend("owner");
      expect(await openBill(late)).toMatchObject({ bill: { status: "stopped" }, comesBack: false });
      await late.get("payBill", await orderOf(late));
      expect(await late.get("billing")).toMatchObject({ plan: "Cottage" });
      expect((await openBill(late)).bill?.status).toBe("paid");
    });

    test("a plan that has stopped comes back as it was, and not as one that goes on for ever", async () => {
      setClock(noon);
      const ended = await as("owner+proven+failed");
      await ended.get("endPlan");
      setClock("2027-02-05T12:00:00Z");
      expect((await openBill(ended)).bill?.status).toBe("stopped");
      await ended.get("payBill", await orderOf(ended));
      expect((await ended.get<Billing>("billing")).bills?.subscription).toMatchObject({
        status: "ending",
        next: null,
      });

      // Somebody has chosen fewer people from the next payment on.
      setClock(noon);
      const odile = await as("owner+proven+failed");
      const fewer = { ...ten, seats: 9 };
      await odile.get("changePlan", { ...fewer, dueNow: "0.00", key: "one" });
      setClock("2027-02-05T12:00:00Z");
      await odile.get("payBill", await orderOf(odile));
      expect((await odile.get<Billing>("billing")).bills).toMatchObject({
        choice: ten,
        coming: { ...fewer, date: "2027-02-19" },
        subscription: { status: "active", next: { amount: "27.00" } },
      });
    });

    test("whoever chooses a plan anew after it has stopped pays no day of it twice", async () => {
      setClock(noon);
      const odile = await as("owner+failed");
      setClock("2027-02-05T12:00:00Z");
      await odile.pretend("proven");
      const before = await billsOf(odile);
      // The old bill is for the days until 19 February. 14 of its 31 days come after today: 13.55 of 30.00.
      const { dueNow, lines, next } = await odile.get<Quote>("quotePlan", ten);
      expect(lines?.map(({ amount }) => amount)).toEqual(["30.00", "-13.55", "30.00"]);
      expect([dueNow, next]).toEqual(["46.45", { amount: "30.00", date: "2027-03-05" }]);
      await odile.get("changePlan", { ...ten, dueNow, key: "one" });
      const after = await billsOf(odile);
      expect(after.map(({ status }) => status)).not.toContain("failed");
      expect(sumOf(after) - sumOf(before) + 3000).toBe(4645);

      // Once those days are over nothing of them is left.
      const late = await as("owner+failed");
      setClock("2027-06-01T12:00:00Z");
      await late.pretend("owner+proven");
      expect((await late.get<Quote>("quotePlan", ten)).dueNow).toBe("60.00");
    });

    test("on a free plan nothing waits for a day that was over long ago", async () => {
      setClock(noon);
      const nell = await as("new");
      setClock("2027-06-01T12:00:00Z");
      await nell.get("signInAgain", { password });
      const three = { plan: "cottage", period: "month", seats: 3 };
      expect(await nell.get("quotePlan", three)).toMatchObject({
        startsAt: "now",
        dueNow: "0.00",
        next: null,
      });
      await nell.get("changePlan", { ...three, dueNow: "0.00", key: "one" });
      expect((await nell.get<Billing>("billing")).bills).toMatchObject({
        choice: three,
        coming: null,
        subscription: { status: "free", next: null },
      });
    });

    test("what is left over from a payment is taken off the next bills", async () => {
      setClock(noon);
      const odile = await as("owner+proven");
      // 200 people for a month, and then two for a year: more is unused than the year costs.
      const before = await billsOf(odile);
      const change = async (choice: object, key: string) => {
        const { dueNow } = await odile.get<Quote>("quotePlan", choice);
        await odile.get("changePlan", { ...choice, dueNow, key });
        return Math.round(Number(dueNow) * 100);
      };
      const paid = await change({ plan: "terrace", period: "month", seats: 200 }, "one");
      expect(await change({ plan: "terrace", period: "year", seats: 10 }, "two")).toBe(0);
      // The year was bought, so there is a bill for it, and all of them come to what was paid.
      const both = await billsOf(odile);
      expect(both).toHaveLength(before.length + 2);
      expect(both[0]).toMatchObject({ amount: "0.00", status: "paid" });
      expect(sumOf(both) - sumOf(before)).toBe(paid);
      const { bills } = await odile.get<Billing>("billing");
      const next = bills?.subscription.next as { amount: string; date: string };
      expect(Number(next.amount)).toBeLessThan(300);
      const count = (await billsOf(odile)).length;
      setClock(`${next.date}T12:00:00Z`);
      await odile.pretend("owner");
      await odile.get("billing");
      const [newest, ...others] = await billsOf(odile);
      expect(others).toHaveLength(count);
      expect(newest?.amount).toBe(next.amount);
      // Only once.
      expect((await odile.get<Billing>("billing")).bills?.subscription.next).toMatchObject({
        amount: "300.00",
      });
    });

    test("every owner has it in writing that a plan ends, and that it goes on", async () => {
      setClock(noon);
      const odile = await as("owner+proven");
      const letter = async () => (await odile.mailTo(`odile@${at}`, "plan-changed")).facts;
      await odile.get("endPlan");
      expect(await letter()).toMatchObject({
        by: "Odile Varnham",
        plan: "Cottage",
        sum: "£0.00",
        day: "9 February 2027",
      });
      await odile.get("keepPlan");
      expect(await letter()).toMatchObject({ plan: "Terrace", day: "21 January 2027" });
    });

    test("whoever takes an end back by choosing the same again buys nothing", async () => {
      setClock(noon);
      const odile = await as("owner+proven");
      const before = await billsOf(odile);
      await odile.get("endPlan");
      expect(await odile.get("quotePlan", ten)).toMatchObject({ dueNow: "0.00", lines: [] });
      await odile.get("changePlan", { ...ten, dueNow: "0.00", key: "one" });
      expect((await odile.get<Billing>("billing")).bills?.subscription.status).toBe("active");
      expect(await billsOf(odile)).toEqual(before);
    });

    test("whoever may not see the bills isn't told that one is missing", async () => {
      const nour = await as("holder+failed");
      expect(await nour.get<Me>("me")).toMatchObject({ missing: null, marks: {} });
      for (const act of ["openBill", "payBill"]) {
        const answer = await nour.refused(act, { number: "SNK-0031", amount: "30.00" });
        expect(answer.message).toContain("You may not do that");
        expect(JSON.stringify(answer)).not.toContain("30.00");
      }
      // Bookkeeping can pay it, and has had the mail as well.
      const imke = await as("bookkeeping+failed");
      expect((await imke.get<Me>("me")).missing).toMatchObject({ amount: "30.00" });
      await imke.mailTo(`imke@${at}`, "payment-failed");
      expect(await imke.get("payBill", await orderOf(imke))).toEqual({ before: false });
    });

    test("whoever joins is paid for from the next payment on, also after fewer were chosen", async () => {
      setClock(noon);
      const odile = await as("owner+proven");
      const count = (await billsOf(odile)).length;
      const nine = { ...ten, seats: 9, dueNow: "0.00", key: "one" };
      await odile.get("changePlan", nine);
      const addresses = ["one@people.example", "two@people.example"];
      await odile.get("invite", { addresses, role: "guest", note: "" });
      for (const [at, email] of addresses.entries()) {
        const { secret } = await odile.mailTo(email, "invitation");
        const visitor = new Visitor(`203.0.113.9${at}`);
        await visitor.get("openLink", { kind: "invite", secret });
        await visitor.get("joinAsNew", { name: "Somebody", password: "nine loose floorboards" });
      }
      expect(await billsOf(odile)).toHaveLength(count);
      expect((await odile.get<Billing>("billing")).bills?.subscription.next).toEqual({
        amount: "33.00",
        date: "2027-02-09",
      });
    });
  });

  test("a page that was opened for somebody saves nothing for somebody else", async () => {
    const browser = await as("owner");
    const headers = { "x-as": "nour" };
    expect(await browser.ask("saveProfile", { name: "Nour" }, headers)).toMatchObject({
      ok: false,
      isOther: true,
    });
    expect((await browser.get<Me>("me")).name).toBe("Odile Varnham");
  });

  test("keeps on what nobody can turn off, and takes no choice that would break a page", async () => {
    const browser = await as("holder");
    const locked = { row: "sign-in", way: "mail", isOn: false };
    const free = { row: "bill", way: "app", isOn: false };
    const before = await browser.get("notifications");
    for (const ticks of [[locked], [free, locked], [{ ...locked, row: "nothing" }], []]) {
      await browser.refused("saveTicks", { ticks });
    }
    expect(await browser.get("notifications")).toEqual(before);

    for (const change of [{ timeZone: "Nowhere/Never" }, { language: "?" }, { text: 7 }]) {
      await browser.refused("saveAppearance", { isEverywhere: true, change });
    }
    expect(await browser.get("appearance")).toBeNull();
    const change = { timeZone: "Asia/Tokyo", mode: "dark" };
    await browser.get("saveAppearance", { isEverywhere: true, change });
    expect(await browser.get("appearance")).toMatchObject(change);
  });

  test("leads only to a page of its own after signing in", () => {
    expect(goOnTo(`${inside.billing.href}#card`)).toBe(`${inside.billing.href}#card`);
    expect(goOnTo(`${inside.bills.href}?number=SNK-0031`)).toBe(
      `${inside.bills.href}?number=SNK-0031`,
    );
    for (const next of [
      "https://somewhere.example/settings",
      "//somewhere.example/settings",
      "/\\somewhere.example",
      "javascript:alert(1)",
      "/settings\n//somewhere.example",
      "/settings/../../elsewhere",
      "/nowhere",
      "",
      null,
    ]) {
      expect(goOnTo(next), String(next)).toBe(inside.keys.href);
    }
  });

  test("has an address for every state, each of which is a page of its own", async () => {
    const { states } = await fileOf("stand-in/states.ts");
    const all = (states as { states: { href: string }[] }[]).flatMap((each) => each.states);
    expect(new Set(all.map(({ href }) => href)).size).toBe(all.length);
    const known = new Set(Object.values(pages).map(({ href }) => href));
    for (const { href } of all) expect(known, href).toContain(href.split("?")[0]);
  });
}
