import { Front } from "@/components/front";
import { Part, Sheet } from "@/components/sheet";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";
import { Anew } from "@/stand-in/anew";
import { Letters } from "@/stand-in/letters";
import { states } from "@/stand-in/states";
import { samplePassword } from "@/stand-in/words";

export const metadata = { ...metadataOf(pages.sample), robots: { index: false } };

const people = [
  ["Odile", "owner", "owns the place, and signs in with a second step"],
  ["Bram", "admin", "looks after people and invitations"],
  ["Imke", "bookkeeping", "does the bills"],
  ["Nour", "holder", "takes keys and brings them back"],
  ["Tobiah", "guest", "sees two keys and nothing else"],
  ["Nell", "new", "has just begun, alone in a new place"],
] as const;

/** For whoever builds with this template. Delete it with the folder stand-in. */
export default function SamplePage() {
  return (
    <Front>
      <Sheet
        page={pages.sample}
        lead="Nothing in this product is real yet. A stand-in answers in place of a server, and here it is put into each state that a page can show."
      >
        <Part id="people" title="Who is there">
          <ul>
            {people.map(([name, word, text]) => (
              <li key={word}>
                <a rel="external" href={`${pages.keys.href}?pretend=normal+${word}`}>
                  {name}
                </a>{" "}
                {text}.
              </li>
            ))}
          </ul>
          <p>
            Everybody’s password is “{samplePassword}”. The codes of Odile’s phone, and every mail
            that would have gone out, are in the post on top of each page.
          </p>
          <Anew />
        </Part>
        {states.map(({ title, states: each }) => (
          <Part key={title} id={title.toLowerCase().replaceAll(" ", "-")} title={title}>
            <ul>
              {each.map(({ label, href }) => (
                <li key={href}>
                  <a rel="external" href={href}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </Part>
        ))}
      </Sheet>
      <section aria-labelledby="mails" className="mx-auto w-full max-w-5xl px-4 pb-16">
        <h2 id="mails" className="wrap-anywhere mb-4 font-bold text-xl">
          All mails
        </h2>
        <Letters />
      </section>
    </Front>
  );
}
