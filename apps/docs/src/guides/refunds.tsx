import { company, ONELINK_HELP, REFUND_DAYS, TERMS_DAY } from "../content/licence.ts";
import { A, GuideLink, List } from "../site/guide-parts";
import { P } from "../site/prose";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: `You can have your money back within ${REFUND_DAYS} days of buying a licence. You needn't say why.`,
  sections: [
    {
      id: "how-to-ask",
      title: "How to ask for it",
      content: (
        <>
          <P>Take the way that suits you:</P>
          <List>
            <li>
              Ask <A href={ONELINK_HELP}>Onelink</A>, which took your payment. The receipt has a
              link to your order.
            </li>
            <li>
              Or write to <A href={`mailto:${company.email}`}>{company.email}</A>. Give the email
              address that you bought with and the day, and never the number of your card.
            </li>
          </List>
          <P>
            You get back all that you paid, with the tax, on the card or account that you paid with.
            How soon it shows there depends on your bank, and often takes a few days.
          </P>
        </>
      ),
    },
    {
      id: "what-happens-then",
      title: "What happens to the licence",
      content: (
        <P>
          It ends with the refund. Take Glowyx UI out of your commercial work then. For anything
          that isn't commercial, you may{" "}
          <GuideLink to="pricing" hash="free">
            go on using it free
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
            If something doesn't work as our docs say, tell us, and we try to put it right. When we
            can't within 30 days, you can have your money back then too, if you bought in the last
            12 months.
          </P>
          <P>
            If you buy as a consumer, the rights that the law gives you stay as they are, also after{" "}
            {REFUND_DAYS} days. This page is of {TERMS_DAY}.
          </P>
        </>
      ),
    },
  ],
};
