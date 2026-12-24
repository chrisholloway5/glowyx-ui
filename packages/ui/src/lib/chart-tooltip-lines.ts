// Classes for the figure of a chart whose tooltip has long values, such as "5.7 kg to 8.6 kg" or "€176,000 -15%". Chart
// Tooltip keeps name and value on one line, and in a plot on a phone the name then breaks into single letters.
export const tooltipLines =
  "[&_[data-slot=chart-tooltip-row]]:flex-wrap [&_[data-slot=chart-tooltip-label]]:[overflow-wrap:break-word] [&_[data-slot=chart-tooltip-value]]:ms-auto [&_[data-slot=chart-tooltip-value]]:max-w-full";
