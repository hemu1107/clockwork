// Paper fund settings shared by server and client. NAV lets the UI show trade sizes in dollars and shares.
export const FUND_NAV_USD = Number(process.env.NEXT_PUBLIC_FUND_NAV_USD) || 25_000_000;
export const AGENT_NAME = "Clockwork agent";

const QUOTE_PAGE = /finance\.yahoo\.com\/quote|marketbeat\.com\/stocks|cnbc\.com\/quotes|cnn\.com\/markets\/stocks|seekingalpha\.com\/symbol|nasdaq\.com\/market-activity|google\.com\/finance|stockanalysis\.com\/stocks|investing\.com\/equities|morningstar\.com\/stocks|robinhood\.com\/stocks|zacks\.com\/stock\/quote|stocktwits\.com\/symbol/i;

/** True for ticker quote pages, which are not evidence for a thesis; sources should be articles. */
export const isQuotePage = (url: string, title: string) =>
  QUOTE_PAGE.test(url) || /stock price|quote & history|stock quote|price, news/i.test(title);

export const usd = (v: number) => {
  if (v >= 1e6) {
    const m = v / 1e6;
    return `$${Number.isInteger(m) ? m : m.toFixed(m >= 10 ? 1 : 2)}M`;
  }
  return v >= 1e3 ? `$${Math.round(v / 1e3)}K` : `$${v.toFixed(0)}`;
};

/** How a decided proposal should be described: withdrawals by the agent are not the PM's rejections. */
export const decisionLabel = (status: string, decidedBy?: string) =>
  status === "approved" ? `Approved by ${decidedBy}` : decidedBy === AGENT_NAME ? "Withdrawn by the agent" : `Rejected by ${decidedBy}`;
