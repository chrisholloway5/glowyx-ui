"use client";

import { Button, usePushMessages } from "glowyx-ui";
import { Bell, BellRing } from "lucide-react";

const words = {
  unknown: "Off",
  unsupported: "This browser has no push messages. On an iPhone, add the site to the home screen.",
  blocked: "Blocked. You can allow them in your browser's settings for this site.",
  off: "Off",
  on: "On: we write when it leaves us, and when it is at your door.",
};

/** Yours sends it on: fetch("/api/push", { method: "POST", body: JSON.stringify(subscription) }). */
const save = (_subscription: PushSubscriptionJSON) =>
  new Promise((resolve) => setTimeout(resolve, 600));

export default function UsePushMessagesBasic() {
  const { status, pending, error, subscribe, unsubscribe } = usePushMessages({
    // A sample. Yours comes from: npx web-push generate-vapid-keys
    publicKey:
      "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
    save,
  });
  const isOn = status === "on";

  return (
    <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground">
      <div className="flex gap-3">
        {isOn ? (
          <BellRing aria-hidden className="mt-0.5 size-5" />
        ) : (
          <Bell aria-hidden className="mt-0.5 size-5" />
        )}
        <div className="flex flex-col gap-1">
          <p className="font-medium">Messages about your parcel</p>
          <p role="status" className="text-muted-foreground text-sm">
            {error ? error.message : words[status]}
          </p>
        </div>
      </div>
      <Button
        variant={isOn ? "outline" : "default"}
        disabled={pending || status === "unsupported" || status === "blocked"}
        focusableWhenDisabled
        onClick={isOn ? unsubscribe : subscribe}
      >
        {pending ? "One moment" : isOn ? "Turn them off" : "Turn them on"}
      </Button>
      <p className="border-border border-t pt-3 text-muted-foreground text-xs">
        Here the button ends with an error, as this page has no service worker. In your app it asks
        for the permission.
      </p>
    </div>
  );
}
