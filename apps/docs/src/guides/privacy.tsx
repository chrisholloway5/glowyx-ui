import { company, TERMS_DAY } from "../content/licence.ts";
import { A, List } from "../site/guide-parts";
import { P } from "../site/prose";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: "This website sets no cookies, shows no advertising and counts no visitors. The package sends us nothing either.",
  sections: [
    {
      id: "who-is-responsible",
      title: "Who is responsible",
      content: (
        <P>
          {company.name}, company number {company.number}, {company.office}. Write to{" "}
          <A href={`mailto:${company.email}`}>{company.email}</A> or call {company.phone} with any
          question about your data.
        </P>
      ),
    },
    {
      id: "when-you-visit",
      title: "When you visit",
      content: (
        <>
          <P>
            This website is hosted by GitHub, in the United States. To send you a page and to keep
            its service secure, GitHub sees and stores your IP address:{" "}
            <A href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
              GitHub's privacy statement
            </A>
            . We never see it. We need a host to run the website, which is our legitimate interest.
          </P>
          <P>
            Your browser remembers what you choose here: light or dark mode, whether things move,
            npm or another package manager, and a theme or font of your own. This stays on your
            device, and is gone when you clear the website's data in your browser.
          </P>
        </>
      ),
    },
    {
      id: "when-you-buy",
      title: "When you buy a licence",
      content: (
        <>
          <P>
            You pay on Stripe's own page. Stripe sells the licence for us through its service
            Onelink, and is itself responsible for your payment data:{" "}
            <A href="https://stripe.com/privacy">Stripe's privacy policy</A>. We see your name, your
            email address, your country or address, your tax number if you gave one, what you
            bought, and whether it was paid. We never see your full card number.
          </P>
          <P>
            We need this to fulfil our contract with you: to know who has a licence, and to help you
            with it. The law also requires us to keep records of sales for six years after the end
            of the financial year. We don't sell your data, and we don't send you advertising.
          </P>
        </>
      ),
    },
    {
      id: "when-you-write",
      title: "When you write to us",
      content: (
        <P>
          We use what you write, and your email address, to answer you. Our{" "}
          <A href={company.contact}>contact form</A> is on our company's website, which has{" "}
          <A href={company.privacy}>a privacy policy of its own</A>. Anything you write in the
          issues and discussions on GitHub is public.
        </P>
      ),
    },
    {
      id: "your-rights",
      title: "Your rights",
      content: (
        <>
          <P>You can ask us at any time:</P>
          <List>
            <li>what data we hold about you, and for a copy of it</li>
            <li>to correct it, to delete it, or to limit how we use it</li>
            <li>to give it to you or to somebody else in a form that a computer can read</li>
          </List>
          <P>
            You can also object to how we use it. If you aren't happy with our answer, you can
            complain to the data protection authority of your country. In the United Kingdom that is{" "}
            <A href="https://ico.org.uk/make-a-complaint/">the Information Commissioner's Office</A>
            .
          </P>
          <P>
            This page was last changed on {TERMS_DAY}. If we ever handle your data differently, it
            will say so here first.
          </P>
        </>
      ),
    },
  ],
};
