export const getPrimaryDeltaClass = value => {
  if (value < 0) {
    return 'primary-delta-loss'
  }
  if (value > 0) {
    return 'primary-delta-gain'
  }
  return 'primary-delta-none'
}

export const getSecondaryDeltaClass = value => {
  if (value < 0) {
    return 'secondary-delta-loss'
  }
  if (value > 0) {
    return 'secondary-delta-gain'
  }
  return 'secondary-delta-none'
}

// Yes, Yahoo Finance has both a positional and request parameter
export const getYahooFinanceUrl = ticker => `https://finance.yahoo.com/quote/${ticker}?p=${ticker}`

// The index used as "the market" when comparing daily performance
export const MARKET_TICKER = '^gspc'

// Returns the market's percent change (as a fraction) on the latest trading day
export const getMarketDailyChange = storeHistory => {
  const history = storeHistory[MARKET_TICKER]?.history
  if (!history || history.length < 2) {
    return 0
  }
  const prev = history[history.length - 2].close
  const curr = history[history.length - 1].close
  return (curr - prev) / prev
}
