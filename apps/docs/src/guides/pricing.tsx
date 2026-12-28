import { Button } from "glowyx-ui";
import { company, licencePlans, proTemplates, REFUND_DAYS } from "../content/licence.ts";
import { sourceUrl } from "../content/site.ts";
import { A, GuideLink, List } from "../site/guide-parts";
import { P } from "../site/prose";
import type { Guide } from "./types";

const onSale = licencePlans.every(({ buy }) => buy);

function Plans() {
  return (
    <ul className="grid max-w-3xl gap-4 sm:grid-cols-2">
      {licencePlans.map(({ id, title, price, who, action, buy }) => (
        <li
          key={id}
          className="flex min-w-0 flex-col gap-4 sm:last:odd:col-span-2 rounded-xl border border-border bg-card p-6 text-card-foreground"
        >
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold text-lg">{title}</h3>
            <p className="text-pretty text-muted-foreground">{who}</p>
          </div>
          <p className="mt-auto flex flex-wrap items-baseline gap-x-2">
            <span className="font-bold text-4xl tabular-nums tracking-tight">${price}</span>{" "}
            <span className="text-muted-foreground">once, plus tax</span>
          </p>
          {buy && (
            <Button
              nativeButton={false}
              render={<a href={buy} />}
              // At twice the text size a phone has no room for the words on one line.
              className="h-auto min-h-10 max-w-full whitespace-normal py-2 text-center"
            >
              {action}
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

export const guide: Guide = {
  lead: "Glowyx UI is free for everything that isn't commercial. For commercial work you pay once, and use it in as many projects as you like.",
  sections: [
    {
      id: "prices",
      title: "For commercial use",
      content: (
        <>
          <Plans />
          {onSale && (
            <P>
              Glowyx UI belongs to {company.name}. Stripe sells the licence for us through its
              service Onelink: you pay by card, in your own currency if you like, and get the
              receipt by email. The receipt is the proof of your licence, so please keep it. Within{" "}
              {REFUND_DAYS} days you can have <GuideLink to="refunds">your money back</GuideLink>.
            </P>
          )}
          {!onSale && (
            <P>
              You can't pay here yet. Until you can,{" "}
              <A href={`mailto:${company.email}`}>ask us for a licence</A>.
            </P>
          )}
          <P>With each licence you get:</P>
          <List>
            <li>
              All components, charts, effects, hooks, icons, sections and templates, including those
              that move to Pro with version {proTemplates.since}.
            </li>
            <li>As many projects as you like, your own and your clients'.</li>
            <li>
              Every version that is out now, and every new one for 12 months, to use for good.
            </li>
          </List>
          <P>
            Do you have a question before you buy? Write to{" "}
            <A href={`mailto:${company.email}`}>{company.email}</A>. The full terms are in{" "}
            <A href={sourceUrl("COMMERCIAL-LICENSE.md")}>the commercial licence</A> and in the{" "}
            <GuideLink to="terms">terms of sale</GuideLink>.
          </P>
        </>
      ),
    },
    {
      id: "free",
      title: "Free without asking",
      content: (
        <>
          <List>
            <li>
              Learning, trying things out, and hobby projects that aren't meant to earn money.
            </li>
            <li>Schools, universities and public research.</li>
            <li>Charities, public health and safety, environmental protection, and government.</li>
          </List>
          <P>
            You may change it and pass it on, with its licence. The terms are the{" "}
            <A href={sourceUrl("LICENSE")}>PolyForm Noncommercial License 1.0.0</A>.
          </P>
          <P>
            From version {proTemplates.since} on, one <A href="/docs/templates/">whole template</A>{" "}
            is free in this way, and the others come only with a licence for commercial use.
          </P>
        </>
      ),
    },
    {
      id: "commercial",
      title: "What needs a licence",
      content: (
        <>
          <List>
            <li>The website, shop or app of a business, including one that is just starting.</li>
            <li>Tools that are used only inside a company.</li>
            <li>Work that a client pays you for.</li>
          </List>
          <P>
            Count the people who write or change code with Glowyx UI in it. Designers, testers and
            the people who use what you make need no licence.
          </P>
          <P>
            This licence applies from version 1.0.1 on. Fonts, the drawings from Lucide and other
            people's work keep the licences they came with.
          </P>
        </>
      ),
    },
  ],
};
