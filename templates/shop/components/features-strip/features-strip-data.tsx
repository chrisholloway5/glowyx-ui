import { HammerIcon, PackageCheckIcon, Undo2Icon, UserRoundXIcon } from "lucide-react";
import type { ReactNode } from "react";
import { promiseWords } from "@/content/home";
import { pages } from "@/content/pages";
import { leavesUntil, returnDays } from "@/content/shop";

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
  title: promiseWords.title,
};

const { sent, back, guest, mended } = promiseWords;

/** Three to five. Promise what you keep to in every order: people hold you to this line. */
export const promises: readonly StripPromise[] = [
  {
    icon: <PackageCheckIcon />,
    title: sent.title,
    text: sent.text(leavesUntil),
    href: pages.delivery.href,
  },
  {
    icon: <Undo2Icon />,
    title: back(returnDays).title,
    text: back(returnDays).text,
    href: pages.delivery.href,
  },
  { icon: <UserRoundXIcon />, title: guest.title, text: guest.text },
  {
    icon: <HammerIcon />,
    title: mended.title,
    text: mended.text,
    href: `${pages.terms.href}#broken`,
  },
];
