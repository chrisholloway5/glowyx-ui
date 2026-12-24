import { Voucher, VoucherAction, VoucherTerms, VoucherTitle, VoucherValue } from "glowyx-ui";

const offers = [
  {
    id: "delivery",
    worth: "Free delivery",
    title: "On your next order",
    terms: "From €25, within Ireland",
    href: "#new",
    link: "See what is new",
  },
  {
    id: "shoes",
    amount: "10.00",
    title: "Running shoes",
    terms: "From €80, on this season's shoes",
    href: "#shoes",
    link: "See the shoes",
  },
  {
    id: "socks",
    percent: 100,
    title: "A second pair of socks",
    terms: "With any pair at full price",
    href: "#socks",
    link: "See the socks",
  },
];

export default function VoucherList() {
  return (
    <ul className="m-0 grid w-full max-w-3xl list-none gap-4 p-0 sm:grid-cols-3">
      {offers.map(({ id, worth, amount, percent, title, terms, href, link }) => (
        <li key={id} className="min-w-0">
          <Voucher
            size="sm"
            orientation="vertical"
            until="2027-05-31"
            timeZone="Europe/Dublin"
            currency="EUR"
            locale="en-IE"
          >
            <VoucherValue amount={amount} percent={percent}>
              {worth}
            </VoucherValue>
            <VoucherTitle>{title}</VoucherTitle>
            <VoucherTerms>{terms}</VoucherTerms>
            <VoucherAction href={href}>{link}</VoucherAction>
          </Voucher>
        </li>
      ))}
    </ul>
  );
}
