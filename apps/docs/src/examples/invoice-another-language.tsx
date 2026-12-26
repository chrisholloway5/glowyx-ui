"use client";

import {
  Invoice,
  InvoiceFacts,
  InvoiceHeader,
  type InvoiceLabels,
  InvoiceLines,
  InvoiceParties,
  InvoiceParty,
  InvoiceTotals,
} from "glowyx-ui";

const german: InvoiceLabels = {
  kinds: {
    invoice: "Rechnung",
    quote: "Angebot",
    "credit-note": "Gutschrift",
    receipt: "Quittung",
  },
  statuses: {
    draft: "Entwurf",
    open: "Offen",
    paid: "Bezahlt",
    overdue: "Überfällig",
    void: "Storniert",
    refunded: "Erstattet",
  },
  name: (kind, number, status) => (number === null ? `${kind}, ${status}` : `${kind} ${number}`),
  issued: "Datum",
  delivered: "Leistung",
  due: "Zahlbar bis",
  validUntil: "Gültig bis",
  taxId: (id) => `MWST-Nr. ${id}`,
  lines: "Positionen",
  description: "Beschreibung",
  quantity: "Menge",
  unitPrice: "Einzelpreis",
  taxRate: "MWST",
  discount: "Rabatt",
  amount: "Betrag",
  taxes: "Steuern",
  rate: "Satz",
  net: "Netto",
  tax: "Steuer",
  total: "Gesamt",
  paid: "Bezahlt",
  amountDue: "Offener Betrag",
  payment: "Zahlung",
};

export default function InvoiceAnotherLanguage() {
  return (
    <Invoice
      number="2027-0051"
      status="overdue"
      currency="CHF"
      locale="de-CH"
      paper="none"
      labels={german}
    >
      <InvoiceHeader>Seeblick Holzbau</InvoiceHeader>
      <InvoiceParties>
        <InvoiceParty
          title="Rechnung an"
          address={{
            name: "Café Morgen",
            line1: "Badenerstrasse 97",
            city: "Zürich",
            postalCode: "8004",
            country: "CH",
          }}
          from="CH"
        />
        <InvoiceParty title="Kontakt">
          <p>rechnung@example.com</p>
        </InvoiceParty>
      </InvoiceParties>
      <InvoiceFacts
        issued="2027-01-04"
        delivered={{ start: "2026-12-14", end: "2026-12-18" }}
        due="2027-02-03"
      />
      <InvoiceLines
        lines={[
          {
            description: "Tresen aus Eiche",
            quantity: "4.20",
            unit: "m",
            unitPrice: "1150.00",
            taxRate: "8.1",
            total: "4830.00",
          },
          {
            description: "Montage",
            quantity: 9,
            unit: "Std.",
            unitPrice: "96.00",
            taxRate: "8.1",
            total: "864.00",
          },
        ]}
      />
      <InvoiceTotals
        rows={[
          { label: "Netto", amount: "5694.00" },
          { label: "MWST 8.1%", amount: "461.20" },
        ]}
        total="6155.20"
      />
    </Invoice>
  );
}
