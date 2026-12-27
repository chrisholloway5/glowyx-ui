"use client";

import { cn } from "cn";
import {
  buttonVariants,
  InlineMessage,
  Link,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelTitle,
} from "glowyx-ui";
import { type ComponentPropsWithoutRef, type ReactNode, useState } from "react";
import {
  type Account,
  account as ourAccount,
  closeBlocked as ourCloseBlocked,
  closeHref as ourCloseHref,
  country as ourCountry,
  labels as ourLabels,
  locale as ourLocale,
} from "./settings-account-data";
import { EmailPanel, OthersPanel } from "./settings-account-emails";
import { type Answer, breaks, type Labels } from "./settings-account-parts";
import { PhonePanel } from "./settings-account-phone";
import { pretend } from "./settings-account-sample";

interface Options {
  /** Aborted once nobody waits for the answer. */
  signal: AbortSignal;
}

/** What your server does. Each returns nothing if it worked, or `{ ok: false, message: "…" }`. */
export interface AccountActions {
  /** Sends a link to the new address, and a mail to the old one. Nothing changes until the link is opened. */
  changeEmail: (address: string, options: Options) => Answer;
  cancelChange: (options: Options) => Answer;
  /** Sends a link to one more address. */
  addEmail: (address: string, options: Options) => Answer;
  removeEmail: (address: string, options: Options) => Answer;
  /** The old one stays as another address, and a change that still waits ends with it. */
  makeMain: (address: string, options: Options) => Answer;
  /** Sends the link once more, to an address that isn't confirmed yet. */
  sendAgain: (address: string, options: Options) => Answer;
  /** `null` takes the number away. Without it there is no panel for a number, nor without `phone` in the account. */
  savePhone?: (phone: string | null, options: Options) => Answer;
}

/** What each panel of the section gets. */
export interface PanelProps {
  account: Account;
  /** Takes over what has just worked, until the page hears of it. */
  update: (change: (now: Account) => Partial<Account>) => void;
  actions: AccountActions;
  isSample: boolean;
  locked?: { reason: ReactNode; action?: ReactNode } | null;
  labels: Labels;
  Heading: "h2";
}

export interface SettingsAccountProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** What is saved now. */
  account?: Account;
  /** Without them the section says that it is a sample. */
  actions?: AccountActions;
  /** Closes the main address, with the reason, where the company sets it. The other panels stay open. */
  locked?: { reason: ReactNode; action?: ReactNode } | null;
  /** Whether the number can't be removed, as the second step sends its codes there. */
  isPhoneNeeded?: boolean;
  /** The country whose numbers can be written without a code, as its two letters. */
  country?: string;
  closeHref?: string;
  /** Why the account can't be closed now, and the ways to change that. */
  closeBlocked?: typeof ourCloseBlocked;
  /** The level of the titles. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<Labels>;
  locale?: string;
}

/** The address that somebody signs in with, the ones that get them back in, their number, and the end. */
export function SettingsAccount({
  account = ourAccount,
  actions,
  locked = null,
  isPhoneNeeded = false,
  country = ourCountry,
  closeHref = ourCloseHref,
  closeBlocked = ourCloseBlocked,
  headingLevel = 2,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: SettingsAccountProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";
  // What has worked here counts until the page hears of something newer. The same in a new object, as
  // when the page only draws itself again, is nothing newer.
  const of = JSON.stringify(account);
  const [last, setLast] = useState({ of, is: account });
  const now = last.of === of ? last.is : account;
  const panel: PanelProps = {
    account: now,
    update: (change) =>
      setLast((before) => {
        const is = before.of === of ? before.is : account;
        return { of, is: { ...is, ...change(is) } };
      }),
    actions: actions ?? pretend,
    isSample: actions === undefined,
    labels,
    Heading,
  };
  const { savePhone } = panel.actions;
  return (
    <div
      {...props}
      className={cn(
        "wrap-break-word mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-6 text-foreground",
        className,
      )}
    >
      <EmailPanel {...panel} locked={locked} />
      <OthersPanel {...panel} locked={locked} />
      {account.phone !== undefined && savePhone && (
        <PhonePanel
          {...panel}
          save={savePhone}
          isNeeded={isPhoneNeeded}
          country={country}
          locale={locale}
        />
      )}
      <SettingsPanel id="close" tone="danger">
        <SettingsPanelHeader>
          <SettingsPanelTitle render={<Heading />}>{labels.close}</SettingsPanelTitle>
          <SettingsPanelDescription>{labels.closeText}</SettingsPanelDescription>
        </SettingsPanelHeader>
        {closeBlocked ? (
          <SettingsPanelBody>
            <div className="flex min-w-0 flex-col gap-2">
              <InlineMessage size="md" tone="info">
                {closeBlocked.text}
              </InlineMessage>
              <ul className="flex min-w-0 flex-wrap gap-x-5 gap-y-1 ps-6 text-sm">
                {closeBlocked.links.map(({ label, href }) => (
                  <li key={label} className="min-w-0">
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </SettingsPanelBody>
        ) : (
          <SettingsPanelFooter>
            <a
              href={closeHref}
              className={cn(buttonVariants({ variant: "destructive", size: "sm" }), breaks)}
            >
              {labels.closeAction}
            </a>
          </SettingsPanelFooter>
        )}
      </SettingsPanel>
    </div>
  );
}
