import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import RedAlert from "@/redAlert/RedAlertClass";
import { getRedAlerts } from "@/request/getRedAlert";
import type { RedAlertData, RocketAlert } from "@/interface/interface";
import citiesLocation from "@data/citiesLocation.json";

vi.mock("@/request/getRedAlert", () => ({ getRedAlerts: vi.fn() }));

const NOW = new Date("2025-01-01T12:00:00Z").getTime();

const fakeAlert = (data: string[]): RocketAlert => ({
  id: "alert-1",
  cat: "1",
  title: "Rocket alert",
  data,
  desc: "Go to a shelter",
});

const expectedResult = (
  response: RocketAlert,
  alarmCites: RedAlertData["alarmCites"]
): RedAlertData => ({
  id: response.id,
  title: response.title,
  desc: response.desc,
  alertsText: response.data,
  timeStamp: NOW,
  alarmCites,
});

describe("RedAlert.alarmCites", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.mocked(getRedAlerts).mockReset();
  });

  it("returns the known cities in the order of the alert", async () => {
    // Deliberately not the order of citiesLocation.json
    const response = fakeAlert(["אילת", "אילות"]);
    vi.mocked(getRedAlerts).mockResolvedValue(response);

    const result = await new RedAlert().alarmCites();

    expect(result).toEqual(
      expectedResult(response, [
        citiesLocation["אילת"],
        citiesLocation["אילות"],
      ])
    );
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("skips an unknown city and logs a warning", async () => {
    const response = fakeAlert(["אילת", "Unknown city", "אילות"]);
    vi.mocked(getRedAlerts).mockResolvedValue(response);

    const result = await new RedAlert().alarmCites();

    expect(result).toEqual(
      expectedResult(response, [
        citiesLocation["אילת"],
        citiesLocation["אילות"],
      ])
    );
    expect(console.warn).toHaveBeenCalled();
  });

  it("returns an alert with no cities when all of them are unknown", async () => {
    const response = fakeAlert(["Unknown city", "Another unknown city"]);
    vi.mocked(getRedAlerts).mockResolvedValue(response);

    const result = await new RedAlert().alarmCites();

    expect(result).toEqual(expectedResult(response, []));
  });

  it.each<[string, RocketAlert | null]>([
    ["there is no response", null],
    [
      "the response has no data",
      { id: "alert-1", cat: "1", title: "", desc: "" } as RocketAlert,
    ],
    ["the data list is empty", fakeAlert([])],
  ])("returns undefined when %s", async (_, response) => {
    vi.mocked(getRedAlerts).mockResolvedValue(response);

    await expect(new RedAlert().alarmCites()).resolves.toBeUndefined();
  });
});
