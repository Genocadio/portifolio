import { describe, expect, it } from "bun:test"
import { formatPeriod, parsePeriod } from "./experience-period.ts"

describe("experience period conversion", () => {
  it("parses existing year-only and ongoing periods", () => {
    expect(parsePeriod("2021 - Present")).toEqual({
      start: "2021-01",
      end: "",
      current: true,
    })
    expect(parsePeriod("2023")).toEqual({
      start: "2023-01",
      end: "",
      current: false,
    })
    expect(parsePeriod("2014-2016")).toEqual({
      start: "2014-01",
      end: "2016-01",
      current: false,
    })
  })

  it("parses month names and formats selected months consistently", () => {
    expect(parsePeriod("Aug 2024 – Dec 2024")).toEqual({
      start: "2024-08",
      end: "2024-12",
      current: false,
    })
    expect(formatPeriod("2024-08", "2024-12", false)).toBe("Aug 2024 – Dec 2024")
  })

  it("keeps an ongoing selection even before a start month is selected", () => {
    expect(parsePeriod(formatPeriod("", "", true))).toEqual({
      start: "",
      end: "",
      current: true,
    })
  })
})
