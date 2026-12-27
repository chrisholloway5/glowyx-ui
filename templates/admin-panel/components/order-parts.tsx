"use client";

import { formatDate, Status } from "glowyx-ui";
import { site } from "@/content/site";
import { states, whenOf } from "@/lib/orders";
import type { Day, Order } from "@/lib/types";

/** The state in a word. Only what waits for somebody has a colour. */
export function OrderStatus({ order, size = "sm" }: { order: Order; size?: "sm" | "md" }) {
  const { label, tone } = states[order.state];
  return (
    <Status tone={tone} size={size} className={tone === "default" ? "text-muted-foreground" : ""}>
      {label}
    </Status>
  );
}

/** "Mon 28 Dec". */
export const dayText = (day: Day, { weekday = true, year = false } = {}) =>
  formatDate(day, {
    locale: site.locale,
    parts: {
      ...(weekday && { weekday: "short" }),
      day: "numeric",
      month: "short",
      ...(year && { year: "numeric" }),
    },
  });

/** The day by which it has to leave, or the day it left. Late is a word, and not a colour alone. */
export function DueText({ order }: { order: Order }) {
  const when = whenOf(order);
  if (when === "left") {
    return (
      <span className="text-muted-foreground">
        {order.left ? `left ${dayText(order.left)}` : dayText(order.due)}
      </span>
    );
  }
  if (when === "today") return <b className="font-medium">today</b>;
  return when === "late" ? (
    <span className="font-medium text-destructive">late, {dayText(order.due)}</span>
  ) : (
    dayText(order.due)
  );
}
