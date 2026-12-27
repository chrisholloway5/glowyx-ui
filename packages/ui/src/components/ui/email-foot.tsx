import { type ComponentPropsWithoutRef, Fragment, type ReactElement, type ReactNode } from "react";
import { EmailTable, emailColors } from "../../lib/email-parts.js";
import { EmailLink, EmailText } from "./email-text.js";

export interface EmailFootLink {
  label: string;
  /** A whole address, with `https://`. */
  href: string;
  /** The address of a small picture that stands for it. While pictures are blocked, `label` does. */
  icon?: string | undefined;
}

export interface EmailFootLabels {
  /** The link that ends the mails. Default `"Unsubscribe"`. */
  unsubscribe: string;
  /** The link to choose among them. Default `"Choose which mails you get"`. */
  settings: string;
}

const english: EmailFootLabels = {
  unsubscribe: "Unsubscribe",
  settings: "Choose which mails you get",
};

export interface EmailFootOwnProps {
  /** Who sends it. In many countries the law asks for an address. Each line of `address` stands alone. */
  sender: { name: string; address?: string | undefined };
  /** Why this person gets it: "You get this because you signed up on alder.example." */
  reason?: ReactNode | undefined;
  /**
   * `news` is what people can say no to, and `renderEmail` asks for `unsubscribe` then. `service` is
   * about an order or an account. Default `"news"`.
   */
  kind?: "news" | "service" | undefined;
  /** Where one press ends these mails, without a password. */
  unsubscribe?: string | undefined;
  /** Where people choose which mails they get. */
  settings?: string | undefined;
  /** Other places: help, the mail as a page. */
  links?: readonly EmailFootLink[] | undefined;
  /** Where else you are. Those with an `icon` show it. */
  social?: readonly EmailFootLink[] | undefined;
  /** Default `"center"`. */
  align?: "start" | "center" | undefined;
  /** The words of its own links. */
  labels?: Partial<EmailFootLabels> | undefined;
}

export type EmailFootProps = EmailFootOwnProps &
  Omit<ComponentPropsWithoutRef<"table">, keyof EmailFootOwnProps | "children">;

const quiet = { color: emailColors.muted };

/** Links beside each other, in the colour of the text around them. */
function row(links: readonly EmailFootLink[]) {
  return links.map(({ label, href, icon }, at) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a mail is drawn once, and nothing in it moves.
    <Fragment key={at}>
      {/* The dot stays with the word before it, and the line may end behind it. */}
      {at ? (icon ? " " : "\u00a0\u00b7 ") : null}
      <EmailLink href={href} style={quiet}>
        {icon ? (
          <img
            data-slot="email-foot-icon"
            src={icon}
            alt={label}
            // For Outlook. The style leaves it open, as `label` is wider while the picture is blocked.
            width={24}
            style={{
              display: "inline-block",
              width: "auto",
              height: "24px",
              lineHeight: "24px",
              border: 0,
              margin: "0 6px",
              verticalAlign: "middle",
            }}
          />
        ) : (
          label
        )}
      </EmailLink>
    </Fragment>
  ));
}

/**
 * The end of a mail: who sent it, why, and the way out. For the `foot` of an `EmailFrame`, or as the last
 * thing in it.
 */
export function EmailFoot({
  sender,
  reason,
  kind = "news",
  unsubscribe,
  settings,
  links = [],
  social = [],
  align = "center",
  labels,
  ...props
}: EmailFootProps): ReactElement {
  const words = { ...english, ...labels };
  const ways = [
    ...(unsubscribe ? [{ label: words.unsubscribe, href: unsubscribe }] : []),
    ...(settings ? [{ label: words.settings, href: settings }] : []),
  ];
  const line = (children: ReactNode, space = 12) => (
    <EmailText size="sm" tone="muted" space={space}>
      {children}
    </EmailText>
  );
  const address = sender.address?.split("\n") ?? [];
  return (
    <EmailTable
      {...props}
      data-slot="email-foot"
      data-email-problem={
        kind === "news" && !unsubscribe
          ? 'News needs a way out: give EmailFoot an "unsubscribe" address, or kind="service" for a mail about an order or an account.'
          : undefined
      }
      align={align === "center" ? align : undefined}
      cell={{ padding: "28px 28px 12px", textAlign: align }}
    >
      {social.length ? line(row(social)) : null}
      {links.length ? line(row(links)) : null}
      {reason ? line(reason) : null}
      {ways.length ? line(row(ways)) : null}
      {line(
        <>
          {sender.name}
          {address.map((part, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as above.
            <Fragment key={at}>
              <br />
              {part}
            </Fragment>
          ))}
        </>,
      )}
    </EmailTable>
  );
}
