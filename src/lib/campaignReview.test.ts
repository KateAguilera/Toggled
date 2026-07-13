import assert from "node:assert/strict";
import { buildPackDisplayDetails, formatPackCreatedAt } from "./campaignReview";

const weeklyPack = buildPackDisplayDetails(
  {
    title: "4-Post Weekly Pack",
    created_at: "2026-07-13T12:30:00.000Z",
    description: "A balanced weekly pack for bookings and client trust.",
    offer_details: "Push BIAB appointments this week",
    campaign_context: [
      "Weekly pack frequency: 4 posts.",
      "User goals: Fill quiet slots, build trust.",
      "Content focus: Bookings, proof, education.",
      "Owner notes: Push BIAB appointments this week.",
    ].join("\n\n"),
  },
  { postCount: 4, captionCount: 3 },
);

assert.equal(weeklyPack.title, "4-Post Weekly Pack");
assert.equal(weeklyPack.goal, "Fill quiet slots, build trust");
assert.equal(weeklyPack.focus, "Bookings, proof, education");
assert.equal(weeklyPack.summary, "Push BIAB appointments this week");
assert.equal(weeklyPack.summaryLabel, "Note");
assert.equal(weeklyPack.countsLabel, "4 posts · 3 captions");
assert.match(weeklyPack.createdAtLabel ?? "", /2026/);
assert.match(weeklyPack.createdAtLabel ?? "", /\d{2}:\d{2}/);
assert.equal(
  weeklyPack.contextSummary,
  "Goal: Fill quiet slots, build trust · Focus: Bookings, proof, education · Note: Push BIAB appointments this week",
);

const laterSameTitlePack = buildPackDisplayDetails(
  {
    title: "4-Post Weekly Pack",
    created_at: "2026-07-13T14:30:00.000Z",
  },
  { postCount: 4, captionCount: 4 },
);

assert.notEqual(weeklyPack.createdAtLabel, laterSameTitlePack.createdAtLabel);
assert.equal(laterSameTitlePack.countsLabel, "4 posts · 4 captions");

const legacyPack = buildPackDisplayDetails(
  {
    title: "Single Post Pack",
    created_at: "not-a-date",
    offer_details: "Promote the new service",
    description: "Introduce the service without changing the saved campaign title.",
  },
  { postCount: 1, captionCount: 1 },
);

assert.equal(legacyPack.goal, "Promote the new service");
assert.equal(legacyPack.summary, "Introduce the service without changing the saved campaign title");
assert.equal(legacyPack.summaryLabel, "Brief");
assert.equal(legacyPack.countsLabel, "1 post · 1 caption");
assert.equal(legacyPack.createdAtLabel, null);

const longNotePack = buildPackDisplayDetails(
  {
    campaign_context: `Owner notes: ${"Make this saved note easy to scan without changing generation or persistence. ".repeat(4)}`,
  },
  { postCount: -2, captionCount: Number.NaN },
);

assert.ok((longNotePack.summary?.length ?? 0) <= 96);
assert.match(longNotePack.summary ?? "", /…$/);
assert.equal(longNotePack.countsLabel, "0 posts · 0 captions");
assert.equal(formatPackCreatedAt(null), null);

console.log("campaignReview display tests passed");
