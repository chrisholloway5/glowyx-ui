"use client";

import { Link, SignupForm } from "glowyx-ui";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { type Period, type PlanId, prices, priceText } from "@/content/prices";
import { pages } from "@/content/site";
import { isPretend, startPlan } from "@/lib/start";

interface Choice {
  plan: PlanId;
  period: Period;
}

function Form({ plan, period }: Choice) {
  return (
    <div className="mx-auto grid w-full max-w-md gap-4 text-start">
      <p className="text-center">
        {prices[plan].name}, {priceText(prices[plan], period)}.{" "}
        <Link href={pages.pricing.href} className="text-inherit underline">
          Compare the plans
        </Link>
      </p>
      <SignupForm
        size="lg"
        label="Your email address"
        buttonLabel="Start a plan"
        note="We send you a link. No password, no card."
        onSubscribe={({ email }, { signal }) => startPlan({ email, plan, period }, signal)}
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

/** The plan in the address, as in "/?plan=house&period=year#start". The buttons beside the prices write it. */
function FormOfAddress() {
  const asked = useSearchParams();
  const plan = asked.get("plan") ?? "";
  return (
    <Form
      plan={Object.hasOwn(prices, plan) ? (plan as PlanId) : "room"}
      period={asked.get("period") === "year" ? "year" : "month"}
    />
  );
}

export function StartForm() {
  return (
    // The page is written before anybody asks for it, so it begins with the free plan.
    <Suspense fallback={<Form plan="room" period="month" />}>
      <FormOfAddress />
    </Suspense>
  );
}
