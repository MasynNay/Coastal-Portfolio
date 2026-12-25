// One source for the public site, both design studies, desktop and island.
export const profile = {
  name: "Masyn Nay",
  location: "Roy, Utah",
  phone: "(801) 941-3063",
  email: "MasynNay33@gmail.com",
  pdf: "/Masyn_Nay_Professional_Resume.pdf",
  summary:
    "I’ve supported clinicians at Davis Hospital and public safety teams at Syracuse City. My work has ranged from troubleshooting remote access for clinical staff to automating Windows administration and planning the IT infrastructure for a new fire station.",
  interestsIntroduction:
    "Outside work, I enjoy photography, videography, music, exploring AI and emerging technology, and gaming on PC and console. I value time with family and pets, hands-on DIY projects, repairs, and learning new skills.",
  additionalSkills:
    "Group Policy, BitLocker, Sophos firewalls, DNS, TCP/IP, Mosyle MDM and VMware",
};

// Midnight in Murray on January 4 is MST. Use the same instant in every visitor's time zone.
export const startTime = Date.parse("2027-01-04T00:00:00-07:00");
const nextRole = {
  employer: "Mountain Medical",
  title: "IT Physician Specialist",
  location: "Murray, UT",
  bullets: [],
};

export function careerAt(now) {
  const started = now >= startTime;
  const { employer, title } = nextRole;
  const position = `${title} at ${employer}`;
  const announcement = started
    ? `I’m an ${position} in Murray, Utah.`
    : `On January 4, 2027, I’ll join ${employer} in Murray, Utah, as an ${title}.`;
  return {
    started,
    headline: started ? position : `Incoming ${position}`,
    introduction: `${announcement} I previously worked as an IT Technician at Syracuse City, where I built PowerShell tools and planned the technology for Fire Station 32. Before that, I supported clinical staff at Davis Hospital.`,
    rotatingTitle: started ? `An ${title}` : "An IT Professional",
    experience: [
      {
        ...nextRole,
        dates: started ? "January 4, 2027 – Present" : "Starts January 4, 2027",
      },
      ...pastRoles,
    ],
  };
}

// Tie each skill to a specific example. A newly accepted role has no implied duties.
const pastRoles = [
  {
    employer: "Syracuse City",
    title: "IT Technician",
    location: "Syracuse, UT",
    dates: "September 2023 – December 24, 2026",
    bullets: [
      {
        text: "Managed Active Directory accounts, groups and permissions for 250+ employees across 10+ departments. Supported Microsoft 365 and Windows Server.",
        skills: ["Active Directory", "Microsoft 365", "Windows Server"],
      },
      {
        text: "Built PowerShell tools for onboarding, offboarding and account changes. Automated software deployment and endpoint remediation with NinjaOne.",
        skills: ["PowerShell", "NinjaOne RMM", "Software deployment"],
      },
      {
        text: "Standardized BIOS settings on 150+ devices with PowerShell and Dell Command | Configure.",
        skills: ["PowerShell", "Endpoint management"],
      },
      {
        text: "Resolved server and network issues for police, fire and other city departments. Configured VLANs, firewall rules, wireless networks and Starlink backup connectivity, and troubleshot VPN access.",
        skills: ["VLANs", "VPN", "WAN failover", "Wireless networking"],
      },
      {
        text: "Led IT planning and installation for Fire Station 32, coordinating vendors, equipment purchases, networking and building technology.",
        skills: ["Infrastructure planning"],
      },
    ],
  },
  {
    employer: "Steward Health Care",
    title: "Information Systems Specialist",
    location: "Layton, UT",
    dates: "November 2021 – July 2022",
    bullets: [
      {
        text: "Supported clinical applications and workstations at Davis Hospital and Medical Center, four clinics and a satellite emergency department.",
        skills: ["Clinical IT"],
      },
      {
        text: "Troubleshot remote access to clinical applications through Citrix and Remote Desktop Protocol (RDP).",
        skills: ["Clinical IT", "Citrix", "RDP"],
      },
      {
        text: "Imaged Windows workstations, configured scanners and mobile devices, and deployed clinical software and updates.",
        skills: ["Software deployment", "Endpoint management"],
      },
    ],
  },
  {
    employer: "Pleasant View City",
    title: "Operations & Maintenance II",
    dates: "2017 – 2021",
    bullets: [
      {
        text: "Selected and installed IT equipment within budget and repaired or replaced wireless access points alongside municipal operations work.",
        skills: ["Wireless networking"],
      },
    ],
  },
  {
    employer: "SeaQuest Aquarium",
    title: "Marine Husbandry Team Member",
    dates: "2016 – 2017 (approx.)",
    bullets: [
      {
        text: "Installed networking hardware, terminated RJ45 cabling, connected workstations and trained staff on point-of-sale and timekeeping systems.",
        skills: ["Ethernet", "Staff training"],
      },
    ],
  },
];

export const skillExamples = new Map();
for (const job of pastRoles) {
  for (const { text, skills } of job.bullets) {
    for (const skill of skills) {
      if (!skillExamples.has(skill)) skillExamples.set(skill, []);
      skillExamples.get(skill).push({ employer: job.employer, text });
    }
  }
}

export const education = [
  { title: "CompTIA A+", institution: "CompTIA", year: "2024" },
  {
    title: "Full-Stack Software Development Certificate",
    institution: "University of Utah / edX",
    year: "2023",
    detail: "4.0 GPA",
  },
];

export const achievements = [
  {
    title: "Fire Station 32",
    description:
      "Led IT planning for Syracuse City’s Fire Station 32. Coordinated vendors, equipment selection, VLANs and wireless coverage for the new station.",
    iconLabel: "32",
    tools: "Infrastructure · VLANs · Wireless",
  },
  {
    title: "Starlink Primary Failover",
    description:
      "Set up Starlink as a backup connection for Syracuse City so public safety teams and city departments could stay connected during network outages.",
    iconLabel: "↗",
    tools: "Primary failover · Network resilience · Public safety",
  },
  {
    title: "Custom AD Administration Tool",
    description:
      "Built a PowerShell application at Syracuse City to handle Active Directory account creation, changes and offboarding.",
    iconLabel: ">_",
    tools: "PowerShell · Active Directory · Automation",
  },
];

export const interests = [
  {
    title: "Creative Pursuits",
    description:
      "Photography, videography, and music offer opportunities to explore creativity and new perspectives.",
  },
  {
    title: "Technology & Gaming",
    description:
      "Enjoy exploring artificial intelligence, emerging technology, and gaming across PC and console platforms.",
  },
  {
    title: "Life Outside of IT",
    description:
      "Value time with family and pets, hands-on DIY projects, repairs, and learning new skills.",
  },
];
