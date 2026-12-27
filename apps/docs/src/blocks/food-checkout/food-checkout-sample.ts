import type { FoodAnswer, FoodOrder } from "./food-checkout-desk";

/*
 * Stands in for your kitchen while the section has no `onOrder` of yours: nothing is ordered. Delete this
 * file once you pass one.
 *
 * Try it with one of these words in the note for the rider: "sold out" lets a dish run out, "refused" has
 * the payment refused, "busy" takes longer, and "offline" gets no answer the first time.
 */

let tries = 0;

export async function pretendToOrder({ note = "", lines }: FoodOrder): Promise<FoodAnswer> {
  await new Promise((done) => setTimeout(done, 900));
  const oranges = lines.find(({ id }) => id === "oranges");
  if (/sold out/i.test(note) && oranges) {
    return {
      ok: false,
      gone: [
        { line: oranges.id, instead: { id: "almond-cake", name: "Almond cake", price: "5.80" } },
      ],
    };
  }
  if (/refused/i.test(note)) return { ok: false, declined: true };
  if (/busy/i.test(note)) return { ok: false, minutes: 65 };
  if (/offline/i.test(note) && tries++ === 0) {
    throw new Error("The sample pretends that no answer came.");
  }
  return { ok: true, number: "72", href: "/orders/72" };
}
