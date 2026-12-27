import { ClauseRef, Link } from "glowyx-ui";
import type { ReactNode } from "react";
import type { LegalPageProps } from "@/components/legal-page/legal-page";
import { pages, site } from "./pages";
import { countries, keptDays, leavesUntil, locale, returnDays } from "./shop";

/**
 * The two pages that a lawyer reads. Both are samples: they say how this shop goes about things, in the order in which
 * people ask, and what stands in square brackets only you can know. What the law of your country wants besides, a
 * lawyer has to tell you. The privacy page is true of the site as it comes, and stops being true with the first thing
 * that you add.
 */

/** Something that is yours to fill in. The page shows it, so that nobody forgets it. */
const Gap = ({ children }: { children: string }) => <mark className="gap">[{children}]</mark>;

const mail = <Link href={`mailto:${site.email}`}>{site.email}</Link>;
const phone = <Link href={`tel:${site.phone.replaceAll(" ", "")}`}>{site.phone}</Link>;
const address = [...site.address.lines, site.address.city, site.address.postcode].join(", ");
const number = new Intl.NumberFormat(locale);
const days = (count: number) => `${number.format(count)} days`;
const names = new Intl.ListFormat(locale, { type: "conjunction" });

const notice: LegalPageProps["notices"] = [
  {
    tone: "warning",
    text: "A sample for a shop that doesn't exist. What stands in square brackets has to be filled in, and a lawyer has to read the rest.",
  },
];

/** What somebody can copy who withdraws. The law of the EU and of the United Kingdom asks for such a text. */
const form: ReactNode = (
  <>
    To {site.name}, {address}, {site.email}: I withdraw from the contract about the following goods:
    … Ordered on … and received on … Name and address: … Date: …
  </>
);

export const terms = {
  title: pages.terms.title,
  description:
    "What holds when you buy something here. We have kept it short, and it is all of it.",
  notices: notice,
  facts: [
    { label: "In force since", date: "2026-11-02" },
    { label: "For", value: "Everything you buy on this website" },
    { label: "Questions", value: mail },
  ],
  summary: [
    { text: "The price you see is the price you pay, with the tax in it.", part: "prices" },
    { text: `You have ${days(returnDays)} to send something back.`, part: "withdrawal" },
    { text: "What breaks too soon is mended, or you get a new one.", part: "broken" },
  ],
  versions: [],
  parts: [
    {
      id: "who",
      title: "Who you buy from",
      clauses: [
        <>
          {site.name}, {address}. You reach us at {mail} and at {phone}, {site.phoneHours}.
        </>,
        <>
          Owner: <Gap>name of the owner or the company</Gap>. Registered at{" "}
          <Gap>register and number</Gap>. Tax number: <Gap>number</Gap>.
        </>,
      ],
    },
    {
      id: "contract",
      title: "How you buy something",
      note: "Your order is an offer. It is a deal when we say yes, which takes a minute.",
      clauses: [
        "What stands on the shelves here is an invitation, and your order is an offer. Before you send it, the last step of the till shows all of it once more, and you can change whatever you like.",
        "We write to you at once that your order is here. The contract is made with our second letter, in which we say that we take it, or when the parcel leaves, whichever comes first.",
        "Should something have run out or stood here with a price that is plainly a slip, we tell you and give back at once what you have paid.",
        <>
          We keep the text of the contract. You can read your order under{" "}
          <Link href={pages.orders.href}>{pages.orders.title}</Link>, and these terms here.
        </>,
      ],
    },
    {
      id: "prices",
      title: "What it costs",
      note: "Nothing is added at the end.",
      clauses: [
        "All prices have the tax of the country in them to which the parcel goes. So they change when you choose another country.",
        <>
          What a parcel costs stands on the page{" "}
          <Link href={pages.delivery.href}>{pages.delivery.title}</Link>, and in your basket from
          the first thing on.
        </>,
        {
          id: "codes",
          text: "A code takes something off the goods, or sends the parcel for nothing. One of each kind counts in one order. It can't be paid out.",
        },
      ],
    },
    {
      id: "paying",
      title: "How you pay",
      clauses: [
        "By card, by bank transfer or on an invoice. We take the money of a card when you order.",
        "For a transfer we put the goods aside for seven days. An invoice is to be paid within 14 days after the parcel has come.",
        "Until it is paid, what we have sent still belongs to us.",
      ],
    },
    {
      id: "delivery",
      title: "How it gets to you",
      clauses: [
        `We send to ${names.format(countries.map(({ name, called }) => called ?? name))}.`,
        `What is ordered by ${leavesUntil} on a working day leaves the same day. When it is likely to be at your door stands beside each article and in the till.`,
        "Whatever happens to a parcel on its way is our worry until you have it in your hands.",
      ],
    },
    {
      id: "withdrawal",
      title: "If you change your mind",
      note: `The law gives you fourteen days. We give you ${number.format(returnDays)}, and the label.`,
      clauses: [
        `You can withdraw from the contract within ${days(returnDays)} without giving a reason. They begin on the day on which you, or somebody you have named, has the goods in hand, and with several parcels on the day of the last one.`,
        <>
          For that you tell us so in plain words before the time is over: by letter, by e-mail to{" "}
          {mail}, or on the page <Link href={pages.giveBack.href}>{pages.giveBack.title}</Link>. You
          can use this text, and you don't have to: “{form}”
        </>,
        {
          id: "money-back",
          text: "We then give back all that you have paid, the usual price of the parcel to you included, within 14 days and the way you paid. We may wait until the goods are here, or until you have shown that they are on their way.",
        },
        "Send the goods back within 14 days after you have told us. The label is on us.",
        "You only have to pay for a loss in value if it comes from more than trying a thing out, as one would in a shop.",
        <>
          It doesn't hold for{" "}
          <Gap>what is made to measure for somebody, if you sell such things</Gap>.
        </>,
      ],
    },
    {
      id: "broken",
      title: "If something is broken",
      note: "Write to us first. Nobody wants a broken bucket back.",
      clauses: [
        "The rights that the law gives you for faulty goods hold in full, for as long as it gives them.",
        "Whoever made it mends it, for nothing. Where that can't be done, you get a new one or your money.",
        <>
          Tell us what is wrong at {mail}, best with a photograph. Don't send anything before we
          have answered.
        </>,
      ],
    },
    {
      id: "liability",
      title: "What we answer for",
      clauses: [
        "We answer without a limit for harm to life and health, for what we do on purpose or by gross neglect, and wherever the law says so.",
        <>
          For the rest: <Gap>what your lawyer writes here for your country</Gap>.
        </>,
      ],
    },
    {
      id: "law",
      title: "If we can't agree",
      clauses: [
        <>
          The law of <Gap>your country</Gap> holds. If you buy as a private person, you keep the
          protection that the law of your own country gives you.
        </>,
        <>
          We <Gap>take part, or don't take part</Gap> in proceedings before{" "}
          <Gap>the arbitration body for consumers in your country</Gap>.
        </>,
        <>
          Should we ever change these terms, those hold that stood here when you ordered. That is
          also true of <ClauseRef to="withdrawal">part</ClauseRef>.
        </>,
      ],
    },
  ],
} satisfies LegalPageProps;

export const privacy = {
  title: pages.privacy.title,
  description: "What we know about you, what for, and when we forget it.",
  notices: notice,
  facts: [
    { label: "In force since", date: "2026-11-02" },
    { label: "For", value: "This website and what you buy on it" },
    { label: "Questions", value: mail },
  ],
  summary: [
    { text: "This website sets no cookies and counts nobody.", part: "website" },
    { text: "Your basket stays in your browser until you order.", part: "browser" },
    { text: "Your address goes to whoever brings the parcel, and to nobody else.", part: "orders" },
    { text: "You can see, correct and delete what is yours.", part: "rights" },
  ],
  versions: [],
  parts: [
    {
      id: "who",
      title: "Who is responsible",
      clauses: [
        <>
          {site.name}, {address}. For all questions about what we know of you, write to {mail}.
        </>,
        <>
          Our officer for data protection: <Gap>name and address, if you need to have one</Gap>.
        </>,
      ],
    },
    {
      id: "website",
      title: "When you look round",
      note: "No cookies, no statistics, nothing from other companies.",
      clauses: [
        "This website sets no cookies and counts nobody. Its pictures and typefaces come from our own server.",
        <>
          Like every server, ours learns the address of your connection, the page you ask for and
          the time. It keeps them for <Gap>so many days</Gap>, to find faults and attacks.
        </>,
      ],
    },
    {
      id: "browser",
      title: "What stays in your browser",
      note: "It lies on your device, and you can delete it there.",
      clauses: [
        {
          text: "Your browser remembers for this website alone, and only once you do one of these things",
          points: [
            "that you have taken away the line above the header, until another one stands there,",
            `the country you have chosen, for ${days(keptDays.country)},`,
            `what is in your basket and what you have put aside, for ${days(keptDays.basket)} after the last change,`,
            `the numbers of your orders and the e-mail address they were made with, for ${days(keptDays.orders)}, so that “${pages.orders.title}” finds them,`,
            `an order that got no answer, for ${days(keptDays.sent)}, so that it isn't placed twice, and`,
            "what you type at the till or into a return, until you close the tab. Nothing of a card is ever in it.",
          ],
        },
        "All of it goes away when you delete the data of this website in your browser. On a computer that others use, do so after you have ordered.",
      ],
    },
    {
      id: "orders",
      title: "When you order",
      clauses: [
        "We need your name, your address and your e-mail address to send you what you have bought, and your telephone number, if you give it, so that the driver can ring. The law allows it because there would be no contract without it.",
        <>
          Your address goes to <Gap>whoever brings your parcels</Gap>, for this parcel alone.
        </>,
        <>
          What you pay with, you tell <Gap>your payment provider</Gap> and not us. They tell us that
          it is paid, and the last four digits of the card.
        </>,
        <>
          The law wants us to keep bills for <Gap>so many</Gap> years. After that we delete them,
          and your address with them.
        </>,
      ],
    },
    {
      id: "letters",
      title: "When you write to us",
      clauses: [
        "We use your address to answer you, and for nothing else.",
        "If you want to hear when something is on the shelf again, we write to you once, and then delete the address.",
        "Reviews stand here with the name you give for them. Write to us, and yours goes.",
      ],
    },
    {
      id: "rights",
      title: "What you can ask of us",
      clauses: [
        "You can ask us what we know about you, and have it corrected, deleted, or handed to you to take along. You can object to what we do with it. One e-mail is enough.",
        <>
          If you think that we do something wrong, you can also turn to{" "}
          <Gap>the authority for data protection where you are</Gap>.
        </>,
      ],
    },
  ],
} satisfies LegalPageProps;
