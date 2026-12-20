function monthInputValue(value: string) {
  const trimmed = value.trim()
  const isoMonth = /^(\d{4})-(\d{2})$/.exec(trimmed)
  if (isoMonth && Number(isoMonth[2]) >= 1 && Number(isoMonth[2]) <= 12) {
    return trimmed
  }

  const yearOnly = /^(\d{4})$/.exec(trimmed)
  if (yearOnly) return `${yearOnly[1]}-01`

  const monthAndYear = /^([a-z]{3,9})[\s,/-]+(\d{4})$/i.exec(trimmed)
  if (!monthAndYear) return ""

  const monthIndex = [
    "jan", "feb", "mar", "apr", "may", "jun",
    "jul", "aug", "sep", "oct", "nov", "dec",
  ].indexOf(monthAndYear[1].slice(0, 3).toLowerCase())
  return monthIndex < 0
    ? ""
    : `${monthAndYear[2]}-${String(monthIndex + 1).padStart(2, "0")}`
}

export function parsePeriod(value: string) {
  if (/^(present|current|now)$/i.test(value.trim())) {
    return { start: "", end: "", current: true }
  }

  const compactYearRange = /^\s*(\d{4})-(\d{4})\s*$/.exec(value)
  const [startText = "", ...endParts] = compactYearRange
    ? [compactYearRange[1], compactYearRange[2]]
    : value.split(/\s*(?:–|—)\s*|\s+-\s+|\s+to\s+/i)
  const endText = endParts.join(" ").trim()
  const current = /^(present|current|now)$/i.test(endText)

  return {
    start: monthInputValue(startText),
    end: current ? "" : monthInputValue(endText),
    current,
  }
}

function formatMonth(value: string) {
  const month = monthInputValue(value)
  if (!month) return ""
  const [year, monthNumber] = month.split("-").map(Number)
  return new Intl.DateTimeFormat("en", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)))
}

export function formatPeriod(start: string, end: string, current: boolean) {
  const formattedStart = formatMonth(start)
  const formattedEnd = current ? "Present" : formatMonth(end)
  if (formattedStart && formattedEnd) return `${formattedStart} – ${formattedEnd}`
  return formattedStart || formattedEnd
}
