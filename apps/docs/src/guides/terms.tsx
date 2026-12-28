import { company, ONELINK_HELP, REFUND_DAYS, TERMS_DAY } from "../content/licence.ts";
import { sourceUrl } from "../content/site.ts";
import { A, GuideLink, List } from "../site/guide-parts";
import { P } from "../site/prose";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: "What holds when you buy a licence for commercial use of Glowyx UI, and when you use this website.",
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
            and without tax. You see the whole sum, with the tax of your country, before you pay.
            You pay once, and nothing renews by itself.
          </P>
          <P>
            Stripe sells the licence for us, through its service Onelink. It takes your payment,
            works out the tax, and sends the receipt and the invoice. On your card's statement the
            payment begins with LINK.COM. For help with a payment, ask{" "}
            <A href={ONELINK_HELP}>Onelink</A>.
          </P>
          <P>
            The licence begins when you have paid. There is nothing to wait for: the package is on
            npm and the source is on GitHub. Your receipt is the proof of your licence, so keep it.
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
            The right to use Glowyx UI for commercial work, for the number of developers that you
            paid for. It covers every version that is out when you buy, and every version of the 12
            months after. You may use those for good. What you may do, and what not, is in{" "}
            <A href={sourceUrl("COMMERCIAL-LICENSE.md")}>the commercial licence</A>, which is a part
            of these terms.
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
            We test Glowyx UI with care, but no software is without faults, and we can't promise
            that it suits every purpose. As far as the law allows, it comes as it is, and we owe you
            no more than what you paid for the licence.
          </P>
          <P>
            Nothing here limits what the law doesn't let us limit, such as our liability for fraud,
            or for death or injury that our negligence causes. If you buy as a consumer, the rights
            that the law gives you stay as they are.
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
          change the website, and it can be out of reach at times. Companies, people and prices in
          the examples are made up.
        </P>
      ),
    },
    {
      id: "law",
      title: "Law and changes",
      content: (
        <>
          <P>
            The law of England and Wales holds, and its courts decide. If you are a consumer in
            another country, you also keep the protection of its law, and can go to a court there.
          </P>
          <P>
            For a licence, the terms hold that stood here on the day you bought it. These are of{" "}
            {TERMS_DAY}.
          </P>
        </>
      ),
    },
  ],
};
