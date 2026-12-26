"use client";

import { Link, SignupForm } from "glowyx-ui";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { type PlanId, prices, priceText } from "@/content/prices";
import { pages } from "@/content/site";
import { isPretend, type Start, startPlan } from "@/lib/start";

/** The plan in an address, as in "/?plan=house&period=year#start". The buttons beside the prices write it. */
function choiceIn(query: Pick<URLSearchParams, "get">): Pick<Start, "plan" | "period"> {
  const plan = query.get("plan") ?? "";
  return {
    plan: Object.hasOwn(prices, plan) ? (plan as PlanId) : "room",
    period: query.get("period") === "year" ? "year" : "month",
  };
}

function choiceText(query: Pick<URLSearchParams, "get">): string {
  const { plan, period } = choiceIn(query);
  return `${prices[plan].name}, ${priceText(prices[plan], period)}.`;
}

const ChoiceOfAddress = () => choiceText(useSearchParams());

export function StartForm() {
  return (
    <div className="mx-auto grid w-full max-w-md gap-4 text-start">
      <p className="text-center">
        {/* The page is written before anybody asks for it, so it begins with the free plan. */}
        <Suspense fallback={choiceText(new URLSearchParams())}>
          <ChoiceOfAddress />
        </Suspense>{" "}
        <Link href={pages.pricing.href} className="text-inherit underline">
          Compare the plans
        </Link>
      </p>
      {/* Not in there too: it would be drawn anew once the script is there, without what somebody has typed. */}
      <SignupForm
        size="lg"
        label="Your email address"
        buttonLabel="Start a plan"
        note="We send you a link. No password, no card."
        onSubscribe={({ email }, { signal }) =>
          startPlan({ email, ...choiceIn(new URLSearchParams(window.location.search)) }, signal)
        }
        labels={{
          confirm: (email) =>
            isPretend ? (
              <>This is a sample, so nothing was sent to {email}.</>
            ) : (
              <>We've sent a link to {email}. It opens your first plan.</>
            ),
        }}
      />
    </div>
  );
}
