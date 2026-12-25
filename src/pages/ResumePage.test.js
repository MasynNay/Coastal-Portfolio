import { act } from "react";
import { createRoot } from "react-dom/client";
import fs from "fs";
import path from "path";
import { careerAt, profile, skillExamples } from "../data/resume";
import RoomContent from "../world/RoomContent";
import ResumePage from "./ResumePage";

const midnight = Date.parse("2027-01-04T07:00:00Z");
let host, root;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  jest.setSystemTime(midnight - 1000);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  jest.useRealTimers();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

test("the accepted offer becomes current only on the Utah start date", () => {
  const before = careerAt(midnight - 1);
  const after = careerAt(midnight);
  expect(before.headline).toBe(
    "Incoming IT Physician Specialist at Mountain Medical",
  );
  expect(before.introduction).toContain("January 4, 2027");
  expect(
    before.experience.filter((job) => job.dates.includes("Present")),
  ).toHaveLength(0);
  expect(after.rotatingTitle).toBe("An IT Physician Specialist");
  expect(after.headline).toBe("IT Physician Specialist at Mountain Medical");
  expect(
    after.experience.filter((job) => job.dates.includes("Present")),
  ).toEqual([
    {
      employer: "Mountain Medical",
      title: "IT Physician Specialist",
      dates: "January 4, 2027 – Present",
      location: "Murray, UT",
      bullets: [],
    },
  ]);
  expect(after.experience.slice(1)).toEqual(before.experience.slice(1));
  expect(after.experience[1]).toMatchObject({
    employer: "Syracuse City",
    title: "IT Technician",
    dates: "September 2023 – December 24, 2026",
  });
});

test("open island rooms switch together without a refresh or invented duties", () => {
  act(() =>
    root.render(
      <>
        <RoomContent id="home" />
        <RoomContent id="resume" />
      </>,
    ),
  );
  const lead = host.querySelector(".world-lead");
  const first = host.querySelector(".experience-entry");
  expect(lead.textContent).toContain(
    "I’ll join Mountain Medical in Murray, Utah",
  );
  expect(first.textContent).toContain("Starts January 4, 2027");
  expect(first.querySelector("ul")).toBeNull();
  expect(host.textContent).not.toContain("Peak Homes");
  expect(host.querySelectorAll(".experience-entry")).toHaveLength(5);
  act(() => jest.advanceTimersByTime(1000));
  expect(lead.textContent).toContain(
    "I’m an IT Physician Specialist at Mountain Medical in Murray, Utah.",
  );
  expect(first.textContent).toContain("January 4, 2027 – Present");
  expect(host.textContent).not.toMatch(/Incoming|I’ll join|Starts January/);
  expect(jest.getTimerCount()).toBe(0);
});

test("a suspended page catches up and a page closed early clears its timer", () => {
  act(() => root.render(<ResumePage />));
  act(() => root.render(null));
  expect(jest.getTimerCount()).toBe(0);
  act(() => root.render(<ResumePage />));
  jest.setSystemTime(midnight + 86400000);
  act(() => {
    window.dispatchEvent(new Event("pageshow"));
  });
  expect(host.querySelector(".resume-headline").textContent).toBe(
    "IT Physician Specialist at Mountain Medical",
  );
  expect(jest.getTimerCount()).toBe(0);
});

test("every skill links to real past work and can be toggled without hiding the timeline", () => {
  act(() => root.render(<ResumePage />));
  const buttons = [...host.querySelectorAll(".resume-skill-list button")];
  const panel = host.querySelector("#resume-examples");
  expect(buttons).toHaveLength(skillExamples.size);
  for (const button of buttons) {
    act(() => button.click());
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(host.querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
    expect(panel.querySelectorAll("p").length).toBeGreaterThan(0);
    expect(panel.textContent).not.toContain("Mountain Medical");
    expect(host.querySelectorAll(".experience-entry")).toHaveLength(5);
  }
  const select = (name) =>
    act(() => buttons.find((b) => b.textContent === name).click());
  select("PowerShell");
  expect(panel.textContent).toContain("150+ devices");
  select("Software deployment");
  expect(panel.textContent).toContain("Syracuse City");
  expect(panel.textContent).toContain("Steward Health Care");
  select("Software deployment");
  expect(panel.textContent).toBe("");
});

test("the shared download is a real same-origin PDF and both archived entries point back", () => {
  act(() => root.render(<ResumePage />));
  const download = host.querySelector("a[download]");
  expect(download.getAttribute("href")).toBe(profile.pdf);
  const file = fs.readFileSync(path.join(process.cwd(), "public", profile.pdf));
  expect(file.subarray(0, 5).toString()).toBe("%PDF-");
  for (const page of ["index.html", "404.html"]) {
    const source = fs.readFileSync(
      path.join(process.cwd(), "public/React-Portfolio", page),
      "utf8",
    );
    expect(source).toContain("https://masynnay.com/resume");
    expect(source).toContain("Archived demo");
  }
});
