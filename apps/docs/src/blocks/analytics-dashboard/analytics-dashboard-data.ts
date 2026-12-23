// Sample data for a small homeware shop. Replace these rows with your own: the dashboard works out
// every total, change and trend from them.

export const locale = "en-US";
export const currency = "USD";

export type PeriodKey = "7d" | "30d" | "12m";

/** One day or month, beside the day or month in the same place of the period before. */
export interface RevenueRow {
  /** Shown as written, so it reads the same on the server and in every time zone. */
  label: string;
  revenue: number;
  previousRevenue: number;
  orders: number;
  previousOrders: number;
  refunds: number;
  previousRefunds: number;
}

export interface CustomerRow {
  label: string;
  new: number;
  returning: number;
}

export interface ChannelRow {
  channel: string;
  sales: number;
}

export interface ProductRow {
  name: string;
  revenue: number;
}

export interface PeriodData {
  /** Reads after "the last", as in "the last 30 days". */
  name: string;
  revenue: readonly RevenueRow[];
  customers: readonly CustomerRow[];
  /** Their sales add up to the period's revenue. */
  channels: readonly ChannelRow[];
  /** The best sellers, largest first. */
  products: readonly ProductRow[];
  target: number;
  targetLabel: string;
}

export interface OrderRow {
  id: string;
  customer: string;
  initials: string;
  status: "Paid" | "Pending" | "Refunded" | "Failed";
  amount: number;
}

type Pair = readonly [current: number, previous: number];

/** Keeps each row on one line. */
function row(label: string, revenue: Pair, orders: Pair, refunds: Pair): RevenueRow {
  return {
    label,
    revenue: revenue[0],
    previousRevenue: revenue[1],
    orders: orders[0],
    previousOrders: orders[1],
    refunds: refunds[0],
    previousRefunds: refunds[1],
  };
}

export const periods: Record<PeriodKey, PeriodData> = {
  "7d": {
    name: "7 days",
    revenue: [
      row("24 Dec", [1038, 1921], [13, 24], [0, 0]),
      row("25 Dec", [872, 1858], [11, 24], [0, 0]),
      row("26 Dec", [1638, 1943], [20, 25], [0, 0]),
      row("27 Dec", [1826, 1812], [22, 22], [1, 1]),
      row("28 Dec", [1604, 1671], [19, 21], [1, 0]),
      row("29 Dec", [1547, 1524], [18, 19], [1, 1]),
      row("30 Dec", [1498, 1417], [18, 18], [1, 1]),
    ],
    customers: [
      { label: "24 Dec", new: 6, returning: 6 },
      { label: "25 Dec", new: 4, returning: 5 },
      { label: "26 Dec", new: 10, returning: 9 },
      { label: "27 Dec", new: 12, returning: 9 },
      { label: "28 Dec", new: 10, returning: 8 },
      { label: "29 Dec", new: 9, returning: 9 },
      { label: "30 Dec", new: 8, returning: 9 },
    ],
    channels: [
      { channel: "Online store", sales: 5513 },
      { channel: "Marketplace", sales: 2906 },
      { channel: "In person", sales: 702 },
      { channel: "Social", sales: 902 },
    ],
    products: [
      { name: "Washed linen duvet cover and pillowcases", revenue: 1820 },
      { name: "Recycled wool throw with fringed edges", revenue: 1392 },
      { name: "Twelve-piece stoneware dinner set", revenue: 1296 },
      { name: "Cast-iron casserole with lid", revenue: 896 },
      { name: "Hand-blown glass carafe with two tumblers", revenue: 480 },
    ],
    target: 14000,
    targetLabel: "Weekly target",
  },
  "30d": {
    name: "30 days",
    revenue: [
      row("1 Dec", [1392, 1418], [18, 18], [1, 1]),
      row("2 Dec", [1348, 1187], [17, 15], [1, 0]),
      row("3 Dec", [1437, 1163], [19, 15], [0, 1]),
      row("4 Dec", [1512, 1214], [19, 15], [1, 0]),
      row("5 Dec", [1706, 1239], [21, 15], [1, 0]),
      row("6 Dec", [1764, 1296], [22, 16], [0, 1]),
      row("7 Dec", [1538, 1467], [20, 19], [0, 0]),
      row("8 Dec", [1583, 1513], [20, 19], [0, 1]),
      row("9 Dec", [1617, 1258], [21, 16], [0, 0]),
      row("10 Dec", [1684, 1231], [20, 16], [1, 1]),
      row("11 Dec", [1752, 1284], [22, 16], [0, 0]),
      row("12 Dec", [1918, 1317], [25, 16], [0, 1]),
      row("13 Dec", [1987, 1353], [24, 17], [0, 0]),
      row("14 Dec", [1803, 1536], [23, 19], [0, 1]),
      row("15 Dec", [1831, 1587], [23, 20], [1, 0]),
      row("16 Dec", [1879, 1329], [24, 17], [0, 1]),
      row("17 Dec", [1921, 1346], [24, 17], [0, 0]),
      row("18 Dec", [1858, 1378], [24, 17], [0, 1]),
      row("19 Dec", [1943, 1392], [25, 17], [0, 0]),
      row("20 Dec", [1812, 1451], [22, 18], [1, 1]),
      row("21 Dec", [1671, 1618], [21, 20], [0, 0]),
      row("22 Dec", [1524, 1652], [19, 20], [1, 0]),
      row("23 Dec", [1417, 1427], [18, 18], [1, 1]),
      row("24 Dec", [1038, 1446], [13, 18], [0, 0]),
      row("25 Dec", [872, 1498], [11, 19], [0, 1]),
      row("26 Dec", [1638, 1573], [20, 20], [0, 0]),
      row("27 Dec", [1826, 1958], [22, 25], [1, 0]),
      row("28 Dec", [1604, 1874], [19, 23], [1, 1]),
      row("29 Dec", [1547, 1712], [18, 21], [1, 0]),
      row("30 Dec", [1498, 1806], [18, 23], [1, 1]),
    ],
    customers: [
      { label: "1–5 Dec", new: 49, returning: 38 },
      { label: "6–10 Dec", new: 55, returning: 41 },
      { label: "11–15 Dec", new: 66, returning: 43 },
      { label: "16–20 Dec", new: 69, returning: 42 },
      { label: "21–25 Dec", new: 42, returning: 33 },
      { label: "26–30 Dec", new: 49, returning: 44 },
    ],
    channels: [
      { channel: "Online store", sales: 22984 },
      { channel: "Marketplace", sales: 13208 },
      { channel: "In person", sales: 8317 },
      { channel: "Social", sales: 4411 },
    ],
    products: [
      { name: "Twelve-piece stoneware dinner set", revenue: 8640 },
      { name: "Cast-iron casserole with lid", revenue: 6720 },
      { name: "Washed linen duvet cover and pillowcases", revenue: 5980 },
      { name: "Recycled wool throw with fringed edges", revenue: 4350 },
      { name: "Hand-blown glass carafe with two tumblers", revenue: 3456 },
    ],
    target: 60000,
    targetLabel: "Monthly target",
  },
  "12m": {
    name: "12 months",
    revenue: [
      row("Jan", [31184, 25931], [397, 348], [8, 7]),
      row("Feb", [27642, 24118], [355, 322], [7, 6]),
      row("Mar", [29317, 25476], [374, 339], [8, 7]),
      row("Apr", [30871, 27263], [392, 362], [8, 7]),
      row("May", [33456, 28394], [421, 378], [9, 7]),
      row("Jun", [32189, 27058], [409, 357], [9, 7]),
      row("Jul", [30463, 26781], [390, 356], [9, 8]),
      row("Aug", [31728, 27946], [402, 368], [10, 8]),
      row("Sep", [35241, 29613], [444, 389], [11, 9]),
      row("Oct", [38614, 32472], [485, 429], [12, 9]),
      row("Nov", [43523, 37864], [545, 496], [14, 10]),
      row("Dec", [48920, 41352], [612, 543], [13, 11]),
    ],
    customers: [
      { label: "Jan", new: 201, returning: 168 },
      { label: "Feb", new: 176, returning: 154 },
      { label: "Mar", new: 187, returning: 161 },
      { label: "Apr", new: 198, returning: 167 },
      { label: "May", new: 215, returning: 177 },
      { label: "Jun", new: 204, returning: 176 },
      { label: "Jul", new: 191, returning: 172 },
      { label: "Aug", new: 199, returning: 175 },
      { label: "Sep", new: 224, returning: 189 },
      { label: "Oct", new: 248, returning: 203 },
      { label: "Nov", new: 289, returning: 218 },
      { label: "Dec", new: 330, returning: 241 },
    ],
    channels: [
      { channel: "Online store", sales: 181785 },
      { channel: "Marketplace", sales: 115681 },
      { channel: "In person", sales: 82630 },
      { channel: "Social", sales: 33052 },
    ],
    products: [
      { name: "Twelve-piece stoneware dinner set", revenue: 64512 },
      { name: "Washed linen duvet cover and pillowcases", revenue: 56810 },
      { name: "Cast-iron casserole with lid", revenue: 46816 },
      { name: "Hand-blown glass carafe with two tumblers", revenue: 31440 },
      { name: "Recycled wool throw with fringed edges", revenue: 29696 },
    ],
    target: 450000,
    targetLabel: "Yearly target",
  },
};

/** The latest first. */
export const recentOrders: readonly OrderRow[] = [
  { id: "#5226", customer: "Maya Lindqvist", initials: "ML", status: "Paid", amount: 144 },
  { id: "#5225", customer: "Theo Marchetti", initials: "TM", status: "Pending", amount: 61.5 },
  { id: "#5224", customer: "Priya Nair", initials: "PN", status: "Paid", amount: 188 },
  { id: "#5223", customer: "Eleanor Whitcombe", initials: "EW", status: "Refunded", amount: 58 },
  { id: "#5222", customer: "Kwame Asante", initials: "KA", status: "Failed", amount: 96.25 },
];
