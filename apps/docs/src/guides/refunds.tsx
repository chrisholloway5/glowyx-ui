import { company, ONELINK_HELP, REFUND_DAYS, TERMS_DAY } from "../content/licence.ts";
import { A, GuideLink, List } from "../site/guide-parts";
import { P } from "../site/prose";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: `You can have your money back within ${REFUND_DAYS} days of buying a licence. You don't have to say why.`,
  sections: [
    {
      id: "how-to-ask",
      title: "How to ask for it",
      content: (
        <>
          <P>Choose the way that suits you:</P>
          <List>
            <li>
              Ask <A href={ONELINK_HELP}>Onelink</A>, which took your payment. The receipt has a
              link to your order.
            </li>
            <li>
              Or write to <A href={`mailto:${company.email}`}>{company.email}</A>. Give the email
              address you bought with and the day you bought, but never your card number.
            </li>
          </List>
          <P>
            You get back everything you paid, including the tax, on the card or account you paid
            with. How soon it arrives depends on your bank, and often takes a few days.
          </P>
        </>
      ),
    },
    {
      id: "what-happens-then",
      title: "What happens to the licence",
      content: (
        <P>
          The licence ends with the refund, so take Glowyx UI out of your commercial work. For
          anything that isn't commercial, you may{" "}
          <GuideLink to="pricing" hash="free">
            go on using it for free
          </GuideLink>
          .
        </P>
      ),
    },
    {
      id: "later",
      title: `After ${REFUND_DAYS} days`,
      content: (
        <>
          <P>
            If something doesn't work as our docs say, tell us and we will try to put it right. If
            we can't within 30 days, you can still have your money back, as long as you bought in
            the last 12 months.
          </P>
          <P>
            If you buy as a consumer, your legal rights are not affected, also after {REFUND_DAYS}{" "}
            days. This page was last changed on {TERMS_DAY}.
          </P>
        </>
      ),
    },
  ],
};
