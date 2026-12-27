import { PhoneIcon, TruckIcon, Undo2Icon, WrenchIcon } from "lucide-react";
import type { ReactNode } from "react";

export interface StripPromise {
  /** A few words, and the fact in them: "60 days to send it back" says more than "Easy returns". */
  title: string;
  /** One short line below, for the condition. */
  text?: string | undefined;
  /** The page where all of it stands. */
  href?: string | undefined;
  /** An icon. Its size and colour come from the section. */
  icon?: ReactNode;
}

export const text = {
  /** The name of the section. It isn't seen, unless you pass `titled`. */
  title: "What you can count on",
};

/** Three to five. Promise what you keep to in every order: people hold you to this line. */
export const promises: readonly StripPromise[] = [
  {
    icon: <TruckIcon />,
    title: "There in 1 to 3 working days",
    text: "Free from €60",
    href: "/delivery-and-returns",
  },
  {
    icon: <Undo2Icon />,
    title: "60 days to send it back",
    text: "Without a reason, free of charge",
    href: "/delivery-and-returns",
  },
  { icon: <WrenchIcon />, title: "Mended for five years", text: "Whatever breaks in daily use" },
  { icon: <PhoneIcon />, title: "A person on the phone", text: "Monday to Friday, 9:00 to 17:00" },
];
