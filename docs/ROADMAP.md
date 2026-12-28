# Coastal Portfolio roadmap

## Paused state

The homepage, both design studies, desktop profile and island About room use the same career record. The résumé works in the browser, desktop and island. Its skill buttons show examples from past work while keeping the full job history visible. The one-page PDF is kept alongside the shared website data.

Mountain Medical is now the current role shown throughout the portfolio. Syracuse City ended December 24, 2026. Development is intentionally paused here. Add new Mountain Medical examples only after Masyn confirms the work, tools and outcomes. Use a fresh PDF when the history changes.

## Next release

| Priority | Visitor experience                                                                                        | How to verify it                                                                                                                                   |
| -------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1        | Share a specific example, such as PowerShell automation, with a link that opens the résumé at that skill. | Open a copied link in a new tab, switch skills, then use Back. An unknown skill should show the full résumé.                                       |
| 2        | Read a short case study about Fire Station 32 or the BIOS rollout from the matching skill or project.     | Each story identifies the problem, Masyn’s contribution and a verified outcome. Omit internal diagrams, credentials and identifying staff details. |
| 3        | Choose a guided island visit through About, Skills, Portfolio and Resume from the welcome screen.         | Keyboard and touch visitors can skip a stop, leave the tour, and return to free exploration without losing inventory or progress.                  |

## Future experiments

- Let visitors collect project stamps and make a local postcard with the public links from their tour. Include an accessible text version and keep personal game saves out of the export.
- Offer a short hiring-manager view with two verified examples, the one-page download and a route back to the full portfolio. Measure success by keyboard steps and time to reach the PDF.
- Check the rendered résumé against the PDF on each update. Compare employer order, dates, links and page count, and flag differences before deployment.

## Regression checks

Run the full React suite, formatting, lint and production build. Verify the downloaded PDF, phone layout, reduced motion, keyboard skill selection, desktop profile and both island rooms. Check that the archived portfolio leads back to the live résumé.
