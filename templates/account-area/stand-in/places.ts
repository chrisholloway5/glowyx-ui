import { mostPeople, planOf } from "@/content/plans";
import { placeOf } from "./common";
import type { Database, Place } from "./database";
import { dayOf, periodAfter } from "./plan-sum";

/** Whether it takes nobody more, whatever is paid. */
export const isFull = ({ plan, members }: Place) =>
  members.length >= (planOf(plan.plan)?.most ?? mostPeople);

/** A place with nobody but its owner in it, and with nothing to pay. */
export function newPlace(id: string, name: string, owner: string): Place {
  const today = dayOf(Date.now());
  const anchor = Number(today.slice(8));
  return {
    id,
    name,
    members: [{ person: owner, role: "owner", status: "active", lastActiveAt: Date.now() }],
    invited: [],
    asking: [],
    keys: [],
    plan: {
      plan: "cottage",
      period: "month",
      seats: 1,
      status: "free",
      isTrial: false,
      from: today,
      to: periodAfter(today, "month", anchor),
      anchor,
      credit: 0,
      missing: null,
      coming: null,
    },
    payment: null,
    billTo: { company: "", address: "", taxNumber: "", email: "" },
    bills: [],
    payments: [],
  };
}

/** Takes somebody out, however they go. Their keys go back to the board: nobody else could say where they are. */
export function takeOut(place: Place, person: string): void {
  place.members = place.members.filter((member) => member.person !== person);
  for (const key of place.keys)
    if (key.holder === person) Object.assign(key, { holder: null, since: null });
}

/** Whoever leaves must not leave a place without anybody who looks after it. */
export function isLastOwner(data: Database, person: string): boolean {
  const at = placeOf(data, person);
  if (at?.belonging.role !== "owner" || at.belonging.status !== "active") return false;
  return !at.place.members.some(
    (each) => each.person !== person && each.role === "owner" && each.status === "active",
  );
}
