# Phase 5 experience

## Navigation and appearance

The public site links to registration or the signed-in dashboard. A collapsible sidebar becomes a native modal navigation drawer at 900px. Interview URLs use the focused shell with an exit to History. Use Save and exit to explicitly pause. Timers continue while away. /ai remains a development-only engineering preview. Authentication and the interview API still enforce access on the server.

styles.css defines semantic colors, measure, spacing, radii, typography, focus and motion. layout.css covers the responsive shell and public pages. practice.css covers charts, forms and practice. The synchronous theme bootstrap reads only rehearsal-theme. Light and dark override the operating system. System follows live preference changes via CSS. If storage is blocked the selection lasts only on that page. This is a device preference shared by users of the browser. No account or interview data goes into Web Storage.

Native controls support keyboard interaction. Escape closes the modal drawer. Radio choices use arrow keys. Add a chip with Enter or the Add button. Long answers and structures use details disclosures. On direct loads the first Tab reveals Skip to content. Route changes and question transitions move focus to new content. The trend plots up to ten recorded scores in completion order on a fixed 0–100 scale. Tab to or select a point for its timestamp (UTC), order and score. The dated list contains the same values. Reduced motion disables transitions and animations.

## Interview preparation

Choose Standard or My resume in New interview. [Review and edit](RESUME.md) the selected evidence before approving generation. Optional adaptive follow-ups keep the same total and difficulty. A locked question shows a progress control and a failed adaptation keeps the existing plan.

## Profile photos

Choose a valid JPEG, PNG or WebP of up to 5 MiB, maximum 4096 pixels per side. The client checks MIME type, signatures and decoded dimensions. Use zoom and horizontal and vertical positioning on the preview. The browser resamples the crop onto a white background and sends only 160 × 160 RGB pixels after confirmation. No original bytes, EXIF data, filename or arbitrary URL is uploaded. The server accepts a fixed-size raster, compresses it into a metadata-free PNG using Node zlib and stores it on the owner document. Each save replaces the previous photo. Removing it restores initials. Storage is bounded to roughly 77 kB per avatar plus database overhead. See [contracts](API.md).

## Activity rules

The authenticated analytics request reuses saved work. Each non-skipped submission earns 5 XP including practice, unfinished work and pending or failed evaluations. Completing an interview with every position answered earns another 20 XP once. Skips, drafts, unanswered positions and retries earn nothing. A five-answer completed interview earns 45 XP. Level is 1 plus the whole number of hundreds of XP. Deleting a session removes its contribution, so XP, levels, streaks and badges can decrease. No client or provider controls awards. Simulated and live sessions count equally as effort, with scores kept separate.

Weekly progress counts non-skip answers since Monday 00:00 UTC. Set 1–100 in Profile, default 10. Only the progress bar stops at the goal. The text reports every completed answer and how many exceeded the target. The activity chart independently shows seven rolling UTC dates. Badges use retained records.

| Badge | Condition |
| --- | --- |
| First step | One submission |
| Full circle | One fully answered, completed interview |
| Finding rhythm | Three consecutive UTC practice days |
| Steady voice | Seven consecutive UTC practice days |
| In the habit | 25 submissions |
| Well rehearsed | Five fully answered, completed interviews |

The dashboard, analytics and achievements compare earned items with the previous in-memory visit to these pages. Newly earned badges and weekly goals get a temporary status message when observed. Reloading or signing out clears this comparison. The badge list remains derived from durable records.

## Local checks

Use npm.cmd run check. Test the mock-only journeys in [README](../README.md) with isolatedMongo() for automation. Exercise appearance across reload, drawer keyboard dismissal, a cropped sample image, replacement and removal, and retry and deletion effects on XP. See [build status](../BUILD_STATUS.md) for the executed checks and outstanding production work.
