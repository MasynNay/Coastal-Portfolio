import { act } from "react";
import { createRoot } from "react-dom/client";
import fs from "fs";
import path from "path";
import { career, profile, skillExamples } from "../data/resume";
import RoomContent from "../world/RoomContent";
import ResumePage from "./ResumePage";

let host, root;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

test("Mountain Medical is the current role immediately", () => {
  expect(career.headline).toBe("IT Physician Specialist at Mountain Medical");
  expect(career.rotatingTitle).toBe("An IT Physician Specialist");
  expect(career.experience[0]).toEqual({
    employer: "Mountain Medical",
    title: "IT Physician Specialist",
    location: "Murray, UT",
    dates: "December 27, 2026 – Present",
    bullets: [],
  });
  expect(career.experience[1]).toMatchObject({
    employer: "Syracuse City",
    title: "IT Technician",
    dates: "September 2023 – December 24, 2026",
  });
});

test("open island rooms show the current role without invented duties", () => {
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
    "I’m an IT Physician Specialist at Mountain Medical in Murray, Utah.",
  );
  expect(first.textContent).toContain("December 27, 2026 – Present");
  expect(first.querySelector("ul")).toBeNull();
  expect(host.textContent).not.toContain("Peak Homes");
  expect(host.querySelectorAll(".experience-entry")).toHaveLength(5);
});

test("the shared career hook has no transition timer", () => {
  act(() => root.render(<ResumePage />));
  expect(host.querySelector(".resume-headline").textContent).toBe(
    career.headline,
  );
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
