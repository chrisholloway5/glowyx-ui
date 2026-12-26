import { formatMoney, type MoneyAmount } from "glowyx-ui";
import { money } from "@/content/house";

/** "£4.50", and "£19" for a round one, as a card has it. */
export const priceOf = (amount: MoneyAmount) => formatMoney(amount, { ...money, trimZeros: true });

/** "£19.00", for sums that stand below each other. */
export const sumOf = (amount: MoneyAmount) => formatMoney(amount, money);
