"use client";

import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelLock,
  SettingsPanelTitle,
  useAnnounce,
  useResend,
} from "glowyx-ui";
import { EllipsisIcon } from "lucide-react";
import { useRef, useState } from "react";
import type { PanelProps } from "./settings-account";
import {
  Address,
  breaks,
  Email,
  InPlace,
  isSame,
  type Labels,
  Line,
  useAct,
  useFocusOn,
  whyNot,
} from "./settings-account-parts";

/** The address that somebody signs in with. While another one waits, both stand here. */
export function EmailPanel({
  account,
  update,
  actions,
  isSample,
  locked,
  labels,
  Heading,
}: PanelProps) {
  const panel = useRef<HTMLElement>(null);
  const focusOn = useFocusOn(panel);
  const [isOpen, setIsOpen] = useState(false);
  /** The address whose first mail went out just now: the next has to wait. */
  const [fresh, setFresh] = useState<string>();
  const { act, pending, said, hush, say } = useAct(labels, isSample);
  const { email, isConfirmed = true, waiting, others } = account;
  const isFree = !locked && !waiting;

  return (
    <SettingsPanel ref={panel} id="email">
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />}>{labels.email}</SettingsPanelTitle>
        <SettingsPanelDescription>{labels.emailText}</SettingsPanelDescription>
      </SettingsPanelHeader>
      {locked && <SettingsPanelLock {...locked} />}
      <SettingsPanelBody>
        <Line
          title={<Address>{email}</Address>}
          state={{
            label: isConfirmed ? labels.confirmed : labels.notConfirmed,
            isGood: isConfirmed,
          }}
          text={waiting ? labels.worksUntil : !isConfirmed && labels.waitingText}
        >
          {!isConfirmed && !waiting && (
            <SendAgain
              labels={labels}
              startWaiting={false}
              send={(signal) => actions.sendAgain(email, { signal })}
              onSent={() => say(isSample ? labels.sample : labels.sentAgain(email))}
              onFail={say}
            />
          )}
          {isFree && !isOpen && (
            <Button
              variant="outline"
              size="sm"
              data-part="change"
              aria-label={labels.changeEmail}
              className={breaks}
              onClick={() => {
                hush();
                setIsOpen(true);
              }}
            >
              {labels.change}
            </Button>
          )}
        </Line>
        {isFree && isOpen && (
          <InPlace
            name="email"
            title={labels.changeEmail}
            submitLabel={labels.sendLink}
            labels={labels}
            onSend={(address, options) => actions.changeEmail(address, options)}
            onDone={(address) => {
              setIsOpen(false);
              setFresh(address);
              update(() => ({ waiting: address }));
              if (isSample) say(labels.sample);
              focusOn("waiting");
            }}
            onCancel={(isSent) => {
              setIsOpen(false);
              if (isSent) say(labels.stopped);
              focusOn("change");
            }}
          >
            <Email
              label={labels.newEmail}
              hint={labels.newEmailHint(email)}
              labels={labels}
              refuse={(address) => {
                if (isSame(address, email)) return labels.sameEmail;
                const isKnown = others.some(
                  (other) => other.isConfirmed && isSame(address, other.address),
                );
                return isKnown ? labels.knownEmail : null;
              }}
            />
          </InPlace>
        )}
        {waiting && (
          // biome-ignore lint/a11y/useSemanticElements: a fieldset is for fields, and here are none
          <div
            role="group"
            aria-label={labels.waitingFor(waiting)}
            data-part="waiting"
            tabIndex={-1}
            className="flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-muted/50 p-4 focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-solid"
          >
            <Line
              title={<Address>{waiting}</Address>}
              state={{ label: labels.waiting, isGood: false }}
              text={labels.waitingText}
            />
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <SendAgain
                key={waiting}
                labels={labels}
                startWaiting={fresh === waiting}
                send={(signal) => actions.sendAgain(waiting, { signal })}
                onSent={() => say(isSample ? labels.sample : labels.sentAgain(waiting))}
                onFail={say}
              />
              <Button
                variant="ghost"
                size="sm"
                loading={pending}
                className={breaks}
                onClick={() =>
                  act(
                    (options) => actions.cancelChange(options),
                    () => {
                      update(() => ({ waiting: null }));
                      focusOn("change");
                      return labels.changeCanceled(email);
                    },
                  )
                }
              >
                {labels.cancelChange}
              </Button>
            </div>
          </div>
        )}
        {said}
      </SettingsPanelBody>
    </SettingsPanel>
  );
}

interface SendAgainProps {
  labels: Labels;
  startWaiting: boolean;
  send: Parameters<typeof useResend>[0]["send"];
  onSent: () => void;
  onFail: (why: string) => void;
}

/** Sends the mail once more, and says how long until it can do so again. It keeps the focus meanwhile. */
function SendAgain({ labels, startWaiting, send, onSent, onFail }: SendAgainProps) {
  const { announce, region } = useAnnounce();
  const { resend, pending, waiting, seconds } = useResend({
    startWaiting,
    offlineMessage: labels.offline,
    send: async (signal) => {
      const answer = await send(signal);
      if (signal.aborted) return answer;
      if (!answer || answer.ok) onSent();
      else if (!answer.canceled) onFail(whyNot(answer, labels));
      return answer;
    },
  });
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        loading={pending}
        aria-disabled={waiting || undefined}
        className={`${breaks} aria-disabled:cursor-not-allowed aria-disabled:opacity-60`}
        onClick={() => (waiting ? announce(labels.againWait(seconds)) : resend())}
      >
        {labels.sendAgain}
        {waiting && <span className="font-normal tabular-nums">{labels.againIn(seconds)}</span>}
      </Button>
      {region}
    </>
  );
}

/** The addresses that get somebody back in. None of them is the main one, which can't be removed. */
export function OthersPanel({
  account,
  update,
  actions,
  isSample,
  locked,
  labels,
  Heading,
}: PanelProps) {
  const panel = useRef<HTMLElement>(null);
  const focusOn = useFocusOn(panel);
  const [isOpen, setIsOpen] = useState(false);
  const { act, pending, said, hush, say } = useAct(labels, isSample);
  const { email, others } = account;
  const refuse = (address: string) => {
    if (isSame(address, email)) return labels.isMainAlready;
    return others.some((other) => isSame(address, other.address)) ? labels.isThereAlready : null;
  };

  return (
    <SettingsPanel ref={panel}>
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />} data-part="others" tabIndex={-1}>
          {labels.others}
        </SettingsPanelTitle>
        <SettingsPanelDescription>{labels.othersText}</SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelBody>
        {others.length > 0 ? (
          <ul className="flex min-w-0 flex-col divide-y divide-border">
            {others.map(({ address, isConfirmed }) => (
              <li key={address} className="py-3 first:pt-0 last:pb-0">
                <Line
                  title={<Address>{address}</Address>}
                  state={{
                    label: isConfirmed ? labels.confirmed : labels.notConfirmed,
                    isGood: isConfirmed,
                  }}
                >
                  <Menu>
                    <MenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={labels.more(address)}
                          disabled={pending}
                          focusableWhenDisabled
                        />
                      }
                    >
                      <EllipsisIcon aria-hidden="true" />
                    </MenuTrigger>
                    <MenuContent align="end">
                      {!isConfirmed && (
                        <MenuItem
                          onClick={() =>
                            act(
                              (options) => actions.sendAgain(address, options),
                              () => labels.sentAgain(address),
                            )
                          }
                        >
                          {labels.sendLinkAgain}
                        </MenuItem>
                      )}
                      {isConfirmed && !locked && (
                        <MenuItem
                          onClick={() =>
                            act(
                              (options) => actions.makeMain(address, options),
                              () => {
                                update((now) => ({
                                  email: address,
                                  waiting: null,
                                  // The old one stays, as another way back in.
                                  others: now.others.map((other) =>
                                    other.address === address
                                      ? { address: now.email, isConfirmed: true }
                                      : other,
                                  ),
                                }));
                                focusOn("others");
                                return labels.isMain(address);
                              },
                            )
                          }
                        >
                          {labels.makeMain}
                        </MenuItem>
                      )}
                      <MenuItem
                        variant="destructive"
                        onClick={() =>
                          act(
                            (options) => actions.removeEmail(address, options),
                            () => {
                              update((now) => ({
                                others: now.others.filter((other) => other.address !== address),
                              }));
                              focusOn("others");
                              return labels.removed(address);
                            },
                          )
                        }
                      >
                        {labels.remove}
                      </MenuItem>
                    </MenuContent>
                  </Menu>
                </Line>
              </li>
            ))}
          </ul>
        ) : (
          !isOpen && <p className="text-muted-foreground text-sm">{labels.noOthers}</p>
        )}
        {isOpen && (
          <InPlace
            name="email"
            title={labels.addEmail}
            submitLabel={labels.sendLink}
            labels={labels}
            onSend={(address, options) => actions.addEmail(address, options)}
            onDone={(address) => {
              setIsOpen(false);
              update((now) => ({ others: [...now.others, { address, isConfirmed: false }] }));
              say(isSample ? labels.sample : labels.added(address));
              focusOn("add");
            }}
            onCancel={(isSent) => {
              setIsOpen(false);
              if (isSent) say(labels.stopped);
              focusOn("add");
            }}
          >
            <Email
              label={labels.newEmail}
              hint={labels.addEmailHint}
              labels={labels}
              refuse={refuse}
            />
          </InPlace>
        )}
        {said}
      </SettingsPanelBody>
      {!isOpen && (
        <SettingsPanelFooter>
          <Button
            variant="outline"
            size="sm"
            data-part="add"
            className={breaks}
            onClick={() => {
              hush();
              setIsOpen(true);
            }}
          >
            {labels.addEmail}
          </Button>
        </SettingsPanelFooter>
      )}
    </SettingsPanel>
  );
}
