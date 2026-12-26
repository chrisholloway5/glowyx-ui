import { PhoneIcon } from "lucide-react";
import type { ReactNode } from "react";

export interface BarLink {
  label: string;
  href: string;
  /** Stands before the words. */
  icon?: ReactNode;
}

/** The title is a moment that somebody may be in right now, and the sentence what you do about it. */
export const text: {
  title: string;
  description: string;
  action: BarLink;
  secondAction: BarLink;
} = {
  title: "Your doors open in a week?",
  description: "We set the plan up with you, in half an hour on the phone.",
  action: { label: "Book a call", href: "#call" },
  // A phone number is its own best label: it can be read out, and dialled by hand.
  secondAction: { label: "(212) 555-0142", href: "tel:+12125550142", icon: <PhoneIcon /> },
};
