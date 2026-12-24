"use client";

import {
  Button,
  type ConfirmIdentityProps,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  FieldLabel,
  Form,
  type FormResult,
  Input,
  StepUpProvider,
  useFormSubmit,
  useStepUp,
} from "glowyx-ui";
import { useRef, useState } from "react";

const wait = () => new Promise((resolve) => setTimeout(resolve, 400));

/** Your server keeps this, by its own clock. Here a confirmation holds for a minute. */
let confirmedAt = Number.NEGATIVE_INFINITY;

async function deleteKey(_name: string): Promise<FormResult> {
  await wait();
  return Date.now() - confirmedAt < 60_000 ? { ok: true } : { ok: false, stepUp: true };
}

async function checkPassword(password: string): Promise<FormResult> {
  await wait();
  if (password !== "open sesame") {
    return { ok: false, errors: { password: 'That isn\'t it. Here it is "open sesame".' } };
  }
  confirmedAt = Date.now();
  return { ok: true };
}

function ConfirmDialog({ open, onOpenChange, action, account, verify }: ConfirmIdentityProps) {
  const { submit, pending, errors } = useFormSubmit((values: { password: string }) =>
    verify("password", values.password),
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm it's you</DialogTitle>
          <DialogDescription>
            Enter the password of {account?.email} to {action}.
          </DialogDescription>
        </DialogHeader>
        <Form errors={errors} onFormSubmit={submit}>
          {/* So that a password manager knows whose password it is. */}
          <input type="text" autoComplete="username" value={account?.email} readOnly hidden />
          <Field name="password">
            <FieldLabel>Password</FieldLabel>
            <Input type="password" autoComplete="current-password" />
            <FieldError />
          </Field>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" loading={pending}>
              Confirm
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function KeyRow({ name, onRemove }: { name: string; onRemove: () => void }) {
  const protect = useStepUp();
  const { submit, pending, message } = useFormSubmit(
    () => protect(() => deleteKey(name), { action: `delete the key ${name}` }),
    { onDone: onRemove },
  );
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <span className="wrap-anywhere text-sm">{name}</span>
      <Button
        variant="outline"
        size="sm"
        loading={pending}
        aria-label={`Delete ${name}`}
        onClick={() => submit({})}
      >
        Delete
      </Button>
      <p role="alert" className="w-full text-destructive text-sm empty:hidden">
        {message}
      </p>
    </li>
  );
}

export default function UseStepUpDeleteAKey() {
  const [keys, setKeys] = useState(["Backup script", "Website", "Old laptop"]);
  const list = useRef<HTMLUListElement>(null);

  function remove(name: string) {
    setKeys((all) => all.filter((each) => each !== name));
    // The pressed button goes with its key, and the focus mustn't go with it.
    list.current?.focus();
  }

  return (
    <StepUpProvider
      methods={["password"]}
      account={{ email: "ada@example.com" }}
      verify={(_method, value = "") => checkPassword(value)}
      dialog={ConfirmDialog}
    >
      <div className="w-full max-w-sm">
        <ul
          ref={list}
          tabIndex={-1}
          aria-label="Keys"
          className="divide-y divide-border rounded-md focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          {keys.map((name) => (
            <KeyRow key={name} name={name} onRemove={() => remove(name)} />
          ))}
        </ul>
        <p role="status" className="text-muted-foreground text-sm">
          {keys.length === 0 && "No keys are left."}
        </p>
      </div>
    </StepUpProvider>
  );
}
