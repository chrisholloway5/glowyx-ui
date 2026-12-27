"use client";

import {
  Button,
  Checkbox,
  ConfirmDialog,
  CopyButton,
  downloadFile,
  Field,
  FieldError,
  FieldItem,
  FieldLabel,
  Form,
  useLeaveGuard,
  usePrint,
} from "glowyx-ui";
import { DownloadIcon, PrinterIcon } from "lucide-react";
import { useRef, useState } from "react";
import { fileName as ourFileName, labels as ourLabels } from "./two-step-setup-data";

export interface RecoveryCodesProps {
  /** The codes, in the order in which they are numbered. */
  codes: readonly string[];
  /** Whose they are, for the file and for the paper. */
  account: string;
  /** Called once somebody has said that they are saved. */
  onFinish: () => void;
  fileName?: string | undefined;
  /** The language of the day in the file. */
  locale: string;
  labels?: Partial<typeof ourLabels> | undefined;
}

/**
 * Recovery codes to copy, to keep as a file or to print, and a way on once they are saved. Whoever
 * leaves the page before that is asked first.
 */
export function RecoveryCodes({
  codes,
  account,
  onFinish,
  fileName = ourFileName,
  locale,
  labels: ownLabels,
}: RecoveryCodesProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [saved, setSaved] = useState(false);
  const { blocked, proceed, stay } = useLeaveGuard(!saved);
  const paper = useRef<HTMLDivElement>(null);
  const { print } = usePrint(paper, { title: fileName.replace(/\.\w+$/, ""), margin: "20mm" });
  // Nothing of this is drawn on a server, whose day may be another one.
  const [day] = useState(() =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date()),
  );
  // A tick that isn't set is no mistake before a press on the button.
  const pressed = useRef(false);

  const file = () =>
    [
      labels.paper(account, day),
      "",
      ...codes.map((code, index) => `${String(index + 1).padStart(2)}. ${code}`),
      "",
      labels.file,
      "",
      // Notepad on an old Windows needs both.
    ].join("\r\n");

  return (
    <div className="flex flex-col gap-5">
      <div className="@container/codes flex flex-col gap-3">
        <div
          ref={paper}
          className="rounded-lg border border-border bg-muted/50 px-4 py-3 print:border-0 print:bg-transparent print:p-0"
        >
          <p className="mb-4 hidden font-medium text-sm print:block">
            {labels.paper(account, day)}
          </p>
          <ol
            aria-label={labels.list}
            className="columns-1 gap-8 font-mono text-sm slashed-zero tabular-nums leading-7 @2xs/codes:columns-2"
          >
            {codes.map((code, index) => (
              <li key={code} className="flex gap-3">
                <span aria-hidden="true" className="w-5 shrink-0 text-end text-muted-foreground">
                  {index + 1}
                </span>
                {/* A code is never cut in two, and reads from left to right in every language. */}
                <bdi className="whitespace-nowrap font-medium">{code}</bdi>
              </li>
            ))}
          </ol>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton
            value={codes.join("\n")}
            label={labels.copy}
            copiedLabel={labels.copied}
            errorLabel={labels.notCopied}
            showLabel
            size="sm"
            variant="outline"
          />
          <Button size="sm" variant="outline" onClick={() => downloadFile(file(), fileName)}>
            <DownloadIcon />
            {labels.download}
          </Button>
          <Button size="sm" variant="outline" onClick={() => void print()}>
            <PrinterIcon />
            {labels.print}
          </Button>
        </div>
      </div>
      <Form
        aria-label={labels.list}
        validationMode="onBlur"
        onSubmitCapture={() => {
          pressed.current = true;
        }}
        onFormSubmit={onFinish}
        className="gap-4"
      >
        <Field
          name="saved"
          validate={(value) => (pressed.current && !value ? labels.notSaved : null)}
        >
          <FieldItem>
            <FieldLabel>
              <Checkbox aria-required checked={saved} onCheckedChange={setSaved} />
              <span className="wrap-anywhere min-w-0">{labels.saved}</span>
            </FieldLabel>
            <FieldError />
          </FieldItem>
        </Field>
        <Button
          type="submit"
          className="wrap-anywhere h-auto min-h-10 w-full whitespace-normal py-2 text-center"
        >
          {labels.finish}
        </Button>
      </Form>
      <ConfirmDialog
        open={blocked !== null}
        onOpenChange={(open) => !open && stay()}
        variant="destructive"
        title={labels.leave.title}
        description={labels.leave.description}
        action={labels.leave.action}
        cancel={labels.leave.cancel}
        onConfirm={proceed}
      />
    </div>
  );
}
