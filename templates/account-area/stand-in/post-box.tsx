"use client";

import {
  CopyButton,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
} from "glowyx-ui";
import { useEffect, useState } from "react";
import { site } from "@/content/site";
import { letterOf, type Mail } from "@/mails/letters";
import { askDesk } from "./ask-desk";
import type { Desk } from "./desk";
import { LetterView } from "./letter";
import { samplePassword } from "./words";

interface PostBoxProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const timeOf = (at: number) =>
  new Intl.DateTimeFormat(site.locale, { timeStyle: "short", timeZone: site.timeZone }).format(at);

/** What a mail service, a phone and a good memory would have, for whoever tries the sample. */
export function PostBox({ open, onOpenChange }: PostBoxProps) {
  const [desk, setDesk] = useState<Desk>();
  const [mail, setMail] = useState<Mail | null>(null);
  const app = desk?.app ?? null;

  useEffect(() => {
    if (!open) return;
    const show = async (id: string | undefined) => {
      if (id) setMail(await askDesk("mail", { id }));
    };
    const look = async () => {
      const next = await askDesk("look", null);
      setDesk(next);
      return next;
    };
    void look().then(({ mails: [first] }) => show(first?.id));
    // A code of the app is a new one after half a minute at most.
    const timer = setInterval(() => void look(), 5000);
    return () => clearInterval(timer);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl">
        <DialogHeader>
          <DialogTitle>The post of the sample</DialogTitle>
          <DialogDescription>
            Mails that would have gone out. Everybody’s password is “{samplePassword}”.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-5">
          {(app || desk?.nextApp) && (
            <dl className="flex flex-wrap gap-x-8 gap-y-2 border-border border-y py-3 text-sm">
              {app && <Code label="Their app shows" code={app.code} />}
              {!app && desk?.nextApp && (
                <Code label="An app that is being set up shows" code={desk.nextApp.code} />
              )}
            </dl>
          )}
          {desk && desk.mails.length === 0 && (
            <EmptyState>
              <EmptyStateTitle>Nothing has come yet</EmptyStateTitle>
              <EmptyStateDescription>
                Sign up, ask for a new password or invite somebody.
              </EmptyStateDescription>
            </EmptyState>
          )}
          {desk && desk.mails.length > 0 && (
            <div className="grid gap-4 md:grid-cols-[16rem_1fr]">
              <ul className="flex max-h-120 flex-col overflow-y-auto border-border border-t max-md:max-h-44">
                {desk.mails.map((each) => (
                  <li key={each.id} className="border-border border-b">
                    <button
                      type="button"
                      aria-current={each.id === mail?.id || undefined}
                      onClick={async () => setMail(await askDesk("mail", { id: each.id }))}
                      className="flex w-full flex-col gap-0.5 px-2 py-2 text-start text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 aria-[current]:bg-muted"
                    >
                      <span className="font-medium">{letterOf(each, "").subject}</span>
                      <span className="wrap-anywhere text-muted-foreground">
                        {timeOf(each.at)}, to {each.to}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {mail && <LetterView mail={mail} />}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Code({ label, code }: { label: string; code: string }) {
  return (
    <div className="flex items-center gap-2">
      <dt>{label}</dt>
      <dd className="flex items-center gap-1 font-bold tabular-nums">
        {code}
        <CopyButton value={code} size="sm" variant="ghost" />
      </dd>
    </div>
  );
}
