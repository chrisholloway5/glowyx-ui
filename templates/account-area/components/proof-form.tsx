"use client";

import { Button, Field, FieldError, FieldLabel, Input, PasswordField } from "glowyx-ui";
import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { silent } from "@/lib/words";

const names = { password: "Password", code: "Code from your app" } as const;
export type Way = keyof typeof names;
export const isWay = (way: string): way is Way => way in names;

interface ProofFormProps {
  /** Whose password it is, for a program that keeps passwords. */
  email: string;
  /** What can be shown. With two of them somebody may change to the other. */
  ways: readonly Way[];
  /** Gives what is wrong, in words, or nothing. */
  onCheck: (way: Way, value: string) => Promise<string | undefined>;
  children: ReactNode;
  /** Its buttons. */
  actions: (submit: { type: "submit"; loading: boolean }) => ReactNode;
}

/** One field for a password or a code. What was typed stays when no answer comes. */
export function ProofForm({ email, ways, onCheck, children, actions }: ProofFormProps) {
  const [chosen, setChosen] = useState<Way>();
  const way = chosen && ways.includes(chosen) ? chosen : (ways[0] ?? "password");
  const [typed, setTyped] = useState<{ way: Way; value: string }>();
  const value = typed?.way === way ? typed.value : "";
  const [problem, setProblem] = useState<{ way: Way; text: string }>();
  const text = problem?.way === way ? problem.text : undefined;
  const [isBusy, setIsBusy] = useState(false);
  const other = ways.find((each) => each !== way);
  const [first] = useState(way);

  const box = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (problem) box.current?.querySelector<HTMLInputElement>("input:not([hidden])")?.focus();
  }, [problem]);

  const submit = async () => {
    const say = (text: string | undefined) => setProblem(text ? { way, text } : undefined);
    if (!value) {
      say(way === "code" ? "Enter the code from your app." : "Enter your password.");
      return;
    }
    setIsBusy(true);
    say(await onCheck(way, value).catch(() => silent));
    setIsBusy(false);
  };

  const field = {
    name: way,
    value,
    // Only the second one. A window gives the first its focus, and has to see before that where the focus came from.
    autoFocus: chosen !== undefined || way !== first,
    onChange: ({ target }: ChangeEvent<HTMLInputElement>) => {
      setTyped({ way, value: target.value });
      setProblem(undefined);
    },
  };
  return (
    // A plain form: Form sends nothing as long as a field is marked, and after a silence the same word is right.
    <form
      ref={box}
      // Whatever a browser may send by itself, a password never stands in an address.
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className="flex min-w-0 flex-col gap-5"
    >
      {children}
      <input type="text" autoComplete="username" value={email} readOnly hidden />
      <Field key={way} invalid={text !== undefined}>
        <FieldLabel>{names[way]}</FieldLabel>
        {way === "code" ? (
          <Input {...field} inputMode="numeric" autoComplete="one-time-code" />
        ) : (
          <PasswordField {...field} autoComplete="current-password" />
        )}
        {text && <FieldError match>{text}</FieldError>}
      </Field>
      {other && (
        <Button
          type="button"
          variant="link"
          className="self-start px-0"
          onClick={() => setChosen(other)}
        >
          {other === "code" ? "Use a code from your app" : "Use your password"}
        </Button>
      )}
      {actions({ type: "submit", loading: isBusy })}
    </form>
  );
}
