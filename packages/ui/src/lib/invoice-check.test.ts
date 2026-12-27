import { describe, expect, it } from "vitest";
import { checkInvoice } from "./invoice-check.js";

const EUR = { currency: "EUR" };

describe("checkInvoice", () => {
  it("is content with lines that are the total, with tax in them", () => {
    expect(checkInvoice({ ...EUR, lines: ["12.50", "7.40"], total: "19.90" })).toBeNull();
  });

  it("is content with net lines and the taxes of the table", () => {
    const taxes = [
      { net: "100.00", tax: "23.00" },
      { net: "50.00", tax: "6.75" },
    ];
    expect(checkInvoice({ ...EUR, lines: ["100.00", 50], taxes, total: "179.75" })).toBeNull();
  });

  it("finds among the rows what explains the difference", () => {
    // Subtotal, shipping, a discount and the tax: the subtotal is in the lines already.
    const rows = ["100.00", "5.00", "-10.00", "21.85"];
    expect(checkInvoice({ ...EUR, lines: ["60.00", "40.00"], rows, total: "116.85" })).toBeNull();
  });

  it("says that the lines don't come to the total", () => {
    const fault = checkInvoice({ ...EUR, lines: ["60.00", "40.00"], rows: ["100.00"], total: 130 });
    expect(fault).toMatch(/^its lines don't add up to its total/);
  });

  it("lets a cent for each line pass and no more", () => {
    const lines = ["3.33", "3.33", "3.33"];
    expect(checkInvoice({ ...EUR, lines, total: "10.02" })).toBeNull();
    expect(checkInvoice({ ...EUR, lines, total: "10.03" })).toMatch(/lines/);
  });

  it("says that the table of taxes doesn't come to the total", () => {
    const taxes = [{ net: "100.00", tax: "23.00" }];
    expect(checkInvoice({ ...EUR, taxes, total: "120.00" })).toMatch(/table of taxes/);
    expect(checkInvoice({ ...EUR, taxes, rows: ["-3.00"], total: "120.00" })).toBeNull();
  });

  it("says that what is due isn't what is left, but not for cash rounded to five", () => {
    expect(checkInvoice({ ...EUR, total: "50.00", paid: "20.00", due: "25.00" })).toMatch(/due/);
    expect(checkInvoice({ ...EUR, total: "50.00", paid: "20.00", due: "30.00" })).toBeNull();
    expect(checkInvoice({ currency: "CHF", total: "50.02", due: "50.00" })).toBeNull();
  });

  it("knows credit notes, whose amounts are below 0", () => {
    const taxes = [{ net: "-40.00", tax: "-9.20" }];
    expect(checkInvoice({ ...EUR, lines: ["-40.00"], taxes, total: "-49.20" })).toBeNull();
    expect(checkInvoice({ ...EUR, lines: ["40.00"], taxes, total: "-49.20" })).toMatch(/lines/);
  });

  it("counts exactly, in the digits of the currency", () => {
    const lines = Array.from({ length: 300 }, () => 0.1);
    expect(checkInvoice({ ...EUR, lines, total: 30 })).toBeNull();
    expect(checkInvoice({ currency: "JPY", lines: [1200, 300], total: "1500" })).toBeNull();
  });

  it("checks nothing without a total, with what isn't an amount and with very many rows", () => {
    expect(checkInvoice({ ...EUR, lines: ["5.00"] })).toBeNull();
    expect(checkInvoice({ ...EUR, lines: ["on request"], total: "5.00" })).toBeNull();
    expect(checkInvoice({ currency: "euros", lines: ["1.00"], total: "5.00" })).toBeNull();
    const rows = Array.from({ length: 11 }, () => "1.00");
    expect(checkInvoice({ ...EUR, lines: ["1.00"], rows, total: "50.00" })).toBeNull();
    expect(checkInvoice({ ...EUR, lines: [], taxes: [], total: "50.00" })).toBeNull();
  });
});
