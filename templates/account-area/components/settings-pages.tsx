"use client";

import { useInterval } from "glowyx-ui";
import { PanelsOf } from "./panels";
import { useAnswer } from "./session";

/*
 * The pages of the settings. Each asks the server and fetches its forms at the same time, and shows them as soon as
 * both are there.
 */

const profile = () => import("./profile").then(({ Profile }) => Profile);
export function ProfilePage() {
  return <PanelsOf answer={useAnswer("profile")} load={profile} />;
}

const appearance = () => import("./appearance").then(({ Appearance }) => Appearance);
export function AppearancePage() {
  return <PanelsOf answer={useAnswer("appearance")} load={appearance} />;
}

const notifications = () => import("./notifications").then(({ Notifications }) => Notifications);
export function NotificationsPage() {
  return <PanelsOf answer={useAnswer("notifications")} load={notifications} />;
}

const security = () => import("./security").then(({ Security }) => Security);
export function SecurityPage() {
  return <PanelsOf answer={useAnswer("security")} load={security} />;
}

const members = () => import("./members").then(({ Members }) => Members);
export function MembersPage() {
  return <PanelsOf answer={useAnswer("team")} load={members} />;
}

/** While the bank thinks about a payment, the page looks again every three seconds. */
function useBilling() {
  const answer = useAnswer("billing");
  useInterval(answer.again, answer.data?.bills?.isUnderWay ? 3000 : null);
  return answer;
}

const billing = () => import("./billing").then(({ Billing }) => Billing);
export function BillingPage() {
  return <PanelsOf answer={useBilling()} load={billing} />;
}

const plan = () => import("./change-plan").then(({ ChangePlan }) => ChangePlan);
export function PlanPage() {
  return <PanelsOf answer={useBilling()} load={plan} />;
}

const bills = () => import("./bills").then(({ Bills }) => Bills);
export function BillsPage() {
  return <PanelsOf answer={useAnswer("bills")} load={bills} />;
}
