import {
  EmailButton,
  EmailDivider,
  EmailFoot,
  EmailFrame,
  EmailHeading,
  EmailImage,
  EmailLink,
  EmailList,
  EmailSection,
  EmailText,
  formatDate,
} from "glowyx-ui";
import { Fragment, type ReactNode } from "react";
import { mails as words } from "@/content/mail-words";
import { newsletters } from "@/content/newsletters";
import { paper } from "@/content/paper";
import { pages } from "@/content/site";
import type { SentLetter } from "@/lib/letters";
import { pictureInMail, whole } from "@/lib/mail-addresses";
import type { Block, Inline } from "@/lib/markdown";

/*
 * The mails, in the colours of the pages. They are drawn on the server alone. Mail programs load no type, so the
 * name is a picture, and the words are in what the reader's computer has that comes nearest.
 */
const titles = "Alegreya, Georgia, 'Times New Roman', serif";
const theme = {
  background: "#dfe8e8",
  card: "#ffffff",
  text: "#0d2a33",
  muted: "#4a5f66",
  primary: "#0d2a33",
  primaryText: "#ffffff",
  link: "#0b6476",
  border: "#c9d6d8",
  radius: 0,
  font: "'Alegreya Sans', Optima, Candara, Calibri, 'Segoe UI', Helvetica, Arial, sans-serif",
};
const dark = {
  background: "#081a21",
  card: "#0d2a33",
  text: "#eef4f1",
  muted: "#a9c1c6",
  primary: "#f5c62f",
  primaryText: "#0d2a33",
  link: "#7fd0dd",
  border: "#25444e",
};

const Title = ({ level, children }: { level: 1 | 2 | 3; children: ReactNode }) => (
  <EmailHeading
    level={level}
    size={level === 1 ? "lg" : level === 2 ? "md" : "sm"}
    style={{ fontFamily: titles }}
  >
    {children}
  </EmailHeading>
);

const Line = ({ inside }: { inside: readonly Inline[] }): ReactNode =>
  inside.map((each, key) => {
    if (each.kind === "text") return each.text;
    // biome-ignore-start lint/suspicious/noArrayIndexKey: a mail is drawn once, and nothing in it moves
    if (each.kind === "code") return <code key={key}>{each.text}</code>;
    if (each.kind === "note") return null;
    const inner = <Line key={key} inside={each.inside} />;
    if (each.kind === "strong") return <strong key={key}>{inner}</strong>;
    if (each.kind === "em") return <em key={key}>{inner}</em>;
    if (each.kind === "link") {
      return (
        <EmailLink key={key} href={whole(each.href)}>
          {inner}
        </EmailLink>
      );
    }
    // biome-ignore-end lint/suspicious/noArrayIndexKey: a mail is drawn once, and nothing in it moves
    return null;
  });

function Part({ block }: { block: Block }): ReactNode {
  switch (block.kind) {
    case "heading":
      return (
        <Title level={block.level}>
          <Line inside={block.inside} />
        </Title>
      );
    case "paragraph":
      return (
        <EmailText>
          <Line inside={block.inside} />
        </EmailText>
      );
    case "list":
      return (
        <EmailList
          ordered={block.ordered}
          items={block.items.map((item) =>
            item.map((part, key) =>
              part.kind === "paragraph" ? (
                // biome-ignore lint/suspicious/noArrayIndexKey: a mail is drawn once, and nothing in it moves
                <Line key={key} inside={part.inside} />
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: a mail is drawn once, and nothing in it moves
                <Part key={key} block={part} />
              ),
            ),
          )}
        />
      );
    case "picture": {
      const width = 544;
      return (
        <>
          <EmailImage
            src={pictureInMail(block.src)}
            alt={block.alt}
            width={width}
            height={Math.round((width * 2) / 3)}
            space={block.caption.length > 0 ? 6 : 16}
          />
          {block.caption.length > 0 && (
            <EmailText size="sm" tone="muted">
              <Line inside={block.caption} />
            </EmailText>
          )}
        </>
      );
    }
    case "quote":
    case "note":
      return (
        <>
          <EmailDivider />
          {block.kind === "note" && block.title.length > 0 && (
            <EmailText space={4}>
              <strong>
                <Line inside={block.title} />
              </strong>
            </EmailText>
          )}
          <Parts blocks={block.inside} />
          {block.kind === "quote" && block.source.length > 0 && (
            <EmailText size="sm" tone="muted">
              <Line inside={block.source} />
            </EmailText>
          )}
          <EmailDivider />
        </>
      );
    // lib/letters.ts stops at what a mail can't show.
    default:
      return null;
  }
}

const Parts = ({ blocks }: { blocks: readonly Block[] }) =>
  // biome-ignore lint/suspicious/noArrayIndexKey: a mail is drawn once, and nothing in it moves
  blocks.map((block, i) => <Part key={i} block={block} />);

/** What every mail has: the name in the water above, and who sends it below. */
function Mail({
  title,
  preview,
  foot,
  children,
}: {
  title: string;
  preview: string;
  foot: ReactNode;
  children: ReactNode;
}) {
  const { day, night } = paper.masthead ?? {};
  return (
    <EmailFrame
      title={title}
      preview={preview}
      lang={paper.locale}
      theme={theme}
      dark={dark}
      foot={foot}
    >
      <EmailSection padding="none">
        {day ? (
          <EmailImage
            src={pictureInMail(day)}
            srcDark={night && pictureInMail(night)}
            alt={paper.name}
            width={600}
            height={168}
            href={whole(pages.home.href)}
            rounded={false}
            space={0}
          />
        ) : null}
      </EmailSection>
      <EmailSection>
        {!day && (
          <EmailText size="lg">
            <strong>{paper.name}</strong>
          </EmailText>
        )}
        {children}
      </EmailSection>
    </EmailFrame>
  );
}

const sender = {
  name: paper.publisher.name,
  address: paper.publisher.lines.join("\n"),
};

/** A letter as it goes out, from the same file as its page. */
export function LetterMail({ letter, sign }: { letter: SentLetter; sign: string }) {
  const { number, subject, sent, from, href, blocks, preview } = letter;
  const day = formatDate(sent, { locale: paper.locale, dateStyle: "long" });
  return (
    <Mail
      title={subject}
      preview={preview}
      foot={
        <EmailFoot
          sender={sender}
          reason={words.foot.letter}
          unsubscribe={whole(`${pages.yours.href}#${sign}`)}
          links={[
            { label: words.foot.asPage, href: whole(href) },
            { label: words.foot.privacy, href: whole(pages.privacy.href) },
          ]}
          labels={{ unsubscribe: words.foot.unsubscribe }}
        />
      }
    >
      <Title level={1}>{subject}</Title>
      <EmailText size="sm" tone="muted">
        {words.letter.line(number, day, from.name)}
      </EmailText>
      <Parts blocks={blocks} />
    </Mail>
  );
}

/** Asks for the press that makes an address certain. `letters` are the ids of those that somebody chose. */
export function ConfirmMail({ letters, sign }: { letters: readonly string[]; sign: string }) {
  const { subject, preview, text, button, address, until, unasked } = words.confirm;
  const chosen = newsletters().filter(({ id }) => letters.includes(id));
  return (
    <Mail
      title={subject}
      preview={preview}
      foot={
        <EmailFoot
          kind="service"
          sender={sender}
          reason={words.foot.confirm}
          links={[{ label: words.foot.privacy, href: whole(pages.privacy.href) }]}
        />
      }
    >
      <Title level={1}>{subject}</Title>
      <EmailText>{text}</EmailText>
      <EmailList
        items={chosen.map(({ id, name, rhythm }) => (
          <Fragment key={id}>
            <strong>{name}</strong> · {rhythm}
          </Fragment>
        ))}
      />
      <EmailButton
        href={whole(`${pages.confirm.href}#${sign}`)}
        size="lg"
        fallback
        fallbackLabel={address}
      >
        {button}
      </EmailButton>
      <EmailText size="sm" tone="muted" space={8}>
        {until}
      </EmailText>
      <EmailText size="sm" tone="muted">
        {unasked}
      </EmailText>
    </Mail>
  );
}
