// Optional network audit of the restored scan URLs. The runtime does not
// depend on this script or on a catalog API; its only requests are for images.
const { execFileSync } = require("node:child_process");
const { writeFileSync } = require("node:fs");
const fallback = require("../src/world/CardArtworkFallbacks.json");
const verified = require("../src/world/CardArtworkVerified.json");
const alternates = require("../src/world/CardScanAlternates.json");
const checkPrimary = process.argv.includes("--primary-alternates");
const primaryUrls = Object.entries(alternates).map(([id, entry]) => {
  if (verified[id]) return verified[id];
  if (Array.isArray(entry)) return entry[0];
  const stem = entry.slice(2);
  return entry.startsWith("p:")
    ? `https://images.pokemontcg.io/${stem}.png`
    : `https://tcgplayer-cdn.tcgplayer.com/product/${stem}_200w.jpg`;
});
const urls = [
  ...new Set(
    checkPrimary
      ? [
          ...primaryUrls,
          ...Object.keys(verified)
            .filter((id) => id.startsWith("fut2020-"))
            .map((id) => verified[id]),
        ]
      : Object.entries(fallback).map(([id, [small]]) => verified[id] || small),
  ),
];
const failures = [];
for (let i = 0; i < urls.length; i += 40) {
  const batch = urls.slice(i, i + 40);
  try {
    const out = execFileSync(
      "curl",
      [
        "--parallel",
        "--parallel-max",
        "6",
        "--head",
        "--location",
        "--silent",
        "--max-time",
        "20",
        "--write-out",
        "%{http_code} %{content_type} %{url_effective}\n",
        ...batch.flatMap((url) => ["-o", "/dev/null", url]),
      ],
      { encoding: "utf8", maxBuffer: 1024 * 1024 },
    );
    for (const line of out.trim().split("\n"))
      if (!/^200 image\//i.test(line)) failures.push(line);
  } catch (e) {
    failures.push(...batch.map((url) => "Request failed " + url));
  }
  if (i % 200 === 0)
    console.log(`Checked ${Math.min(i + 40, urls.length)} / ${urls.length}`);
}
// Some image servers do not implement HEAD correctly. Test ordinary GET
// before calling such a scan unavailable.
const remaining = [];
for (const failure of failures) {
  if (/^404 /i.test(failure)) {
    remaining.push(failure);
    continue;
  }
  const url = failure.split(" ").at(-1);
  try {
    const response = execFileSync(
      "curl",
      [
        "--location",
        "--silent",
        "--max-time",
        "15",
        "-o",
        "/dev/null",
        "--write-out",
        "%{http_code} %{content_type}",
        url,
      ],
      { encoding: "utf8" },
    );
    if (!/^200 image\//i.test(response)) remaining.push(`${response} ${url}`);
  } catch {
    remaining.push(failure);
  }
}
if (remaining.length) console.log(remaining.join("\n"));
if (process.argv[2])
  writeFileSync(process.argv[2], JSON.stringify(remaining, null, 2) + "\n");
console.log(
  `${urls.length - remaining.length} of ${urls.length} distinct thumbnail URLs answered with an image.`,
);
