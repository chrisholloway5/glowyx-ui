import { company, ONELINK_HELP, REFUND_DAYS, TERMS_DAY } from "../content/licence.ts";
import { sourceUrl } from "../content/site.ts";
import { A, GuideLink, List } from "../site/guide-parts";
import { P } from "../site/prose";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: "The terms that apply when you buy a licence for commercial use of Glowyx UI, and when you use this website.",
  sections: [
    {
      id: "who-we-are",
      title: "Who we are",
      content: (
        <>
          <P>
            Glowyx UI and this website belong to {company.name}, a private limited company
            registered in England and Wales.
          </P>
          <List>
            <li>Company number: {company.number}</li>
            <li>Registered office: {company.office}</li>
            <li>
              Email: <A href={`mailto:${company.email}`}>{company.email}</A>
            </li>
            <li>Phone: {company.phone}</li>
            <li>
              Contact form: <A href={company.contact}>on our company's website</A>
            </li>
          </List>
        </>
      ),
    },
    {
      id: "buying",
      title: "Buying a licence",
      content: (
        <>
          <P>
            The prices are on <GuideLink to="pricing">Licence and prices</GuideLink>, in US dollars
            and before tax. You see the full amount, including the tax of your country, before you
            pay. You pay once, and nothing renews automatically.
          </P>
          <P>
            Stripe sells the licence for us through its service Onelink. It takes your payment,
            works out the tax, and sends the receipt and the invoice. On your card statement the
            payment starts with LINK.COM. For help with a payment, ask{" "}
            <A href={ONELINK_HELP}>Onelink</A>.
          </P>
          <P>
            Your licence starts as soon as you have paid. There is nothing to wait for: the package
            is on npm and the source is on GitHub. Your receipt is the proof of your licence, so
            please keep it.
          </P>
        </>
      ),
    },
    {
      id: "what-you-get",
      title: "What you get",
      content: (
        <>
          <P>
            You get the right to use Glowyx UI for commercial work, for the number of developers you
            paid for. It covers every version that is out when you buy, and every version released
            in the 12 months after. You may use those versions for good. What you may and may not do
            is set out in <A href={sourceUrl("COMMERCIAL-LICENSE.md")}>the commercial licence</A>,
            which is part of these terms.
          </P>
          <P>
            You can have your money back within {REFUND_DAYS} days, for any reason:{" "}
            <GuideLink to="refunds">Refunds</GuideLink> says how.
          </P>
        </>
      ),
    },
    {
      id: "what-we-promise",
      title: "What we promise, and what we don't",
      content: (
        <>
          <P>
            We test Glowyx UI with care, but no software is free of faults, and we can't promise
            that it suits every purpose. As far as the law allows, it is provided as it is, and we
            are liable to you for no more than you paid for the licence.
          </P>
          <P>
            Nothing here limits any liability that the law doesn't allow us to limit, such as for
            fraud, or for death or injury caused by our negligence. If you buy as a consumer, your
            legal rights are not affected.
          </P>
        </>
      ),
    },
    {
      id: "this-website",
      title: "This website",
      content: (
        <P>
          You may read it, try everything on it, and copy the code as its licence allows. We may
          change the website, and it may be unavailable at times. The companies, people and prices
          in the examples are made up.
        </P>
      ),
    },
    {
      id: "law",
      title: "Law and changes",
      content: (
        <>
          <P>
            These terms are governed by the law of England and Wales, and its courts decide any
            dispute. If you are a consumer in another country, you also keep the protection of the
            law there, and can go to a court there.
          </P>
          <P>
            The terms that apply to your licence are those published here on the day you bought it.
            This page was last changed on {TERMS_DAY}.
          </P>
        </>
      ),
    },
  ],
};
