import { ContactDetail, ContactDetails, Link } from "glowyx-ui";
import { Hang } from "@/components/hang";
import { LetterForm } from "@/components/letter-form";
import { budgets, files, sentence, steps, topics } from "@/content/contact";
import { pages, site } from "@/content/site";
import { words } from "@/content/words";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.contact);

export default function Contact() {
  return (
    <>
      <Hang margin={<h1 className="title text-lg lg:pt-3">{pages.contact.title}</h1>}>
        <p className="display text-[clamp(2.125rem,1.1rem+4vw,4.75rem)]">{sentence}</p>
      </Hang>

      <Hang
        spacing="sm"
        margin={
          <ContactDetails icons={false} size="sm" className="max-lg:mb-8">
            <ContactDetail kind="email" term={words.email} copy={false}>
              {site.email}
            </ContactDetail>
            <ContactDetail term={words.studio}>{site.place}</ContactDetail>
            <ContactDetail term={words.time}>{site.free}</ContactDetail>
          </ContactDetails>
        }
      >
        <p className="hidden max-w-[42rem] text-lg noscript:block">
          {words.form.withoutScripts} <Link href={`mailto:${site.email}`}>{site.email}</Link>
        </p>
        <div className="max-w-[42rem] noscript:hidden">
          <LetterForm
            {...{ topics, budgets, files }}
            reply={site.reply}
            mailTo={site.email}
            privacy={pages.privacy}
          />
        </div>
      </Hang>

      <Hang margin={<h2 className="note lg:pt-1">{words.andThen}</h2>}>
        <ol className="grid gap-x-8 gap-y-8 sm:grid-cols-3">
          {steps.map(({ title, text }, at) => (
            <li key={title} className="border-border border-t pt-4">
              <span className="note">{at + 1}</span>
              <h3 className="title mt-2 text-xl">{title}</h3>
              <p className="mt-2 text-pretty text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </Hang>
    </>
  );
}
