"use client";

import { Button, downloadFile, Link, usePrint } from "glowyx-ui";
import { ContactIcon, GlobeIcon, MailIcon, MapPinIcon, PhoneIcon, PrinterIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { address, phone } from "./cv-page-private";

interface Person {
  name: string;
  trade: string;
  email: string | null;
  site: string | null;
}

/** The signs that part the fields of a contact file, as text. */
const plain = (value: string) => value.replace(/[\\,;]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** A contact as phones and mail programs read it: vCard 3.0, which all of them know. */
function contactFile({ name, trade, email, site }: Person): string {
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    // Which part of a name is the family's differs from country to country, so it stays whole.
    `N:;${plain(name)};;;`,
    `FN:${plain(name)}`,
    `TITLE:${plain(trade)}`,
    email && `EMAIL;TYPE=INTERNET:${plain(email)}`,
    phone && `TEL;TYPE=CELL:${plain(phone)}`,
    address.length > 0 && `ADR;TYPE=HOME:;;${plain(address.join(", "))};;;;`,
    site && `URL:${site}`,
    "END:VCARD",
    "",
  ]
    .filter((line) => typeof line === "string")
    .join("\r\n");
}

/** Whether the page is on its way to paper, also from the browser's own menu. */
function useOnPaper(): boolean {
  const [isOnPaper, setOnPaper] = useState(false);
  useEffect(() => {
    // At once: the browser takes the page as it is when the event ends.
    const begin = () => flushSync(() => setOnPaper(true));
    const end = () => setOnPaper(false);
    window.addEventListener("beforeprint", begin);
    window.addEventListener("afterprint", end);
    return () => {
      window.removeEventListener("beforeprint", begin);
      window.removeEventListener("afterprint", end);
    };
  }, []);
  return isOnPaper;
}

/** A long label breaks, and doesn't push the page wide. */
const breaking =
  "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal py-1 @max-2xl/section:min-h-10";

function Way({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex min-w-0 items-baseline gap-2 [&>svg]:size-[1em] [&>svg]:shrink-0 [&>svg]:translate-y-[0.12em] [&>svg]:text-muted-foreground">
      {icon}
      <span className="wrap-anywhere min-w-0">{children}</span>
    </li>
  );
}

export interface CvPageContactProps extends Person {
  place: ReactNode;
  showPrivate: boolean;
  /** The `id` of the sheet, which is printed alone. */
  sheet: string;
  labels: { contact: string; print: string; save: string };
}

/** The ways to reach somebody, and the two buttons: the part of the page that runs in the browser. */
export function CvPageContact({
  place,
  showPrivate,
  sheet,
  labels,
  ...person
}: CvPageContactProps) {
  const { name, email, site } = person;
  const paper = useRef<HTMLElement>(null);
  const { print, printing } = usePrint(paper, { title: name, margin: "15mm" });
  const isOnPaper = useOnPaper();
  const hasPrivate = showPrivate || printing || isOnPaper;

  return (
    <>
      <div className="mt-5 flex flex-wrap gap-2 @min-[48rem]/section:absolute @min-[48rem]/section:end-0 @min-[48rem]/section:bottom-full @min-[48rem]/section:mt-0 @min-[48rem]/section:mb-4 @min-[48rem]/section:justify-end print:hidden">
        <Button
          variant="outline"
          size="sm"
          className={breaking}
          loading={printing}
          onClick={() => {
            paper.current = document.getElementById(sheet);
            return print();
          }}
        >
          <PrinterIcon aria-hidden />
          {labels.print}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className={breaking}
          onClick={() =>
            downloadFile(contactFile(person), `${name}.vcf`, { type: "text/vcard;charset=utf-8" })
          }
        >
          <ContactIcon aria-hidden />
          {labels.save}
        </Button>
      </div>
      {(place || email || site || hasPrivate) && (
        <ul
          aria-label={labels.contact}
          className="mt-4 flex min-w-0 list-none flex-wrap gap-x-6 gap-y-1.5 p-0"
        >
          {place && <Way icon={<MapPinIcon aria-hidden />}>{place}</Way>}
          {email && (
            <Way icon={<MailIcon aria-hidden />}>
              <Link href={`mailto:${email}`} variant="quiet" tone="default">
                {email}
              </Link>
            </Way>
          )}
          {site && (
            <Way icon={<GlobeIcon aria-hidden />}>
              {/* The address itself is the text, so it is on paper too. */}
              <Link href={site} variant="quiet" tone="default">
                {site.replace(/^https?:\/\/|\/$/g, "")}
              </Link>
            </Way>
          )}
          {hasPrivate && phone && (
            <Way icon={<PhoneIcon aria-hidden />}>
              <Link href={`tel:${phone.replace(/[^+\d]/g, "")}`} variant="quiet" tone="default">
                <bdi dir="ltr">{phone}</bdi>
              </Link>
            </Way>
          )}
          {hasPrivate && address.length > 0 && (
            <Way icon={<ContactIcon aria-hidden />}>
              <bdi>{address.join(", ")}</bdi>
            </Way>
          )}
        </ul>
      )}
    </>
  );
}
