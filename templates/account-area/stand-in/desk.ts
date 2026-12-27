import type { Mail } from "@/mails/letters";
import type { Caller } from "@/server/caller";
import { takeCard } from "./billing";
import { errandIn, idIn, personIn, presentIn } from "./common";
import { type Database, keep, open, type Pretending } from "./database";
import { inTurn } from "./one-by-one";
import { secretFor } from "./post";
import { pretend } from "./pretend";
import { sampleDatabase } from "./sample";
import { appCodeOf } from "./secrets";

/*
 * What the sample shows of itself: the mails that would have gone out, what somebody's app shows, and a way into
 * every state. No true service may ever answer such questions.
 */

export interface Desk {
  /** The newest first. */
  mails: Mail[];
  /** What the app of whoever is here shows now, and for how many seconds. `null` without an app. */
  app: { code: string; seconds: number } | null;
  /** The same for the key that they are just setting up. */
  nextApp: { code: string; seconds: number } | null;
  pretending: Pretending;
}

export interface DeskActs {
  look(input: null): Desk;
  /** One mail with its secret, as it lies in the box of whoever got it. */
  mail(input: { id: string }): Mail | null;
  pretend(input: { words: string }): null;
  startAnew(input: null): null;
  /** The page of the payment service has a card for us. */
  card(input: { last4: string }): null;
}
export type DeskAct = keyof DeskActs;

type Doing<Name extends DeskAct> = (
  data: Database,
  input: Parameters<DeskActs[Name]>[0],
  caller: Caller,
) => Promise<ReturnType<DeskActs[Name]>>;

const codeNow = async (person: string, batch: number) => ({
  code: await appCodeOf(person, batch, Date.now()),
  seconds: 30 - (Math.floor(Date.now() / 1000) % 30),
});

const doings: { [Name in DeskAct]: Doing<Name> } = {
  look: async (data, _, caller) => {
    const signingIn = errandIn(data, await idIn(caller, "sign-in"));
    const here = await presentIn(data, caller);
    const person = here?.person ?? personIn(data, signingIn?.person ?? null);
    return {
      mails: data.post,
      app: person?.app == null ? null : await codeNow(person.id, person.app),
      nextApp: here ? await codeNow(here.person.id, here.person.apps + 1) : null,
      pretending: data.pretending,
    };
  },
  mail: async (data, { id }) => {
    const mail = data.post.find((each) => each.id === id);
    return mail ? { ...mail, secret: await secretFor(mail) } : null;
  },
  pretend: async (data, { words }, caller) => {
    await pretend(data, caller, String(words));
    return null;
  },
  startAnew: async (data, _, caller) => {
    Object.assign(data, await sampleDatabase());
    await pretend(data, caller, "out owner");
    return null;
  },
  card: async (data, { last4 }, caller) => {
    const here = await presentIn(data, caller);
    if (here && /^\d{4}$/.test(last4)) takeCard(here.place, last4);
    return null;
  },
};

type Run<Name extends DeskAct> = (
  input: Parameters<DeskActs[Name]>[0],
  caller: Caller,
) => Promise<{ ok: true; data: ReturnType<DeskActs[Name]> }>;

const opened = <Name extends DeskAct>(name: Name): Run<Name> => {
  return (input, caller) =>
    inTurn(async () => {
      const data = await open();
      const answer = await doings[name](data, input, caller);
      keep(data);
      return { ok: true, data: answer };
    });
};

export const desk: { [Name in DeskAct]: Run<Name> } = {
  look: opened("look"),
  mail: opened("mail"),
  pretend: opened("pretend"),
  startAnew: opened("startAnew"),
  card: opened("card"),
};
