# Nick's Off-Season: spec

Santa already keeps a list of who was good. In January he uses it to run a betting shop for resolutions. No money: stakes are strands of tinsel.

Success: 12 months of 2026 can be re-priced using only earlier days, and the shop shows how often it was wrong. A slip edited in Box is always caught. Prices and settlements never come from a model.

Not doing: real money, accounts, anything that writes to GitHub.

| Word | Meaning | In code |
|---|---|---|
| chance | one day or week on which a resolution can be kept or broken | `chances` |
| record | kept chances out of all past chances | `record` |
| slip | the printed bet, one text file | `slip` |
| seal | sha256 of the slip, kept on the Sprite, not in Box | `seal` |
| pencil | a slip in Box that no longer matches its seal | `pencilled` |

## Acceptance
- AC1 "I'll take Sundays off" is judged only on Sundays, kept when there is no activity.
- AC2 "ship something every week" is judged on whole Monday-to-Sunday weeks; a week cut by the range is left out.
- AC3 "code every day" is judged per day. "take weekends off" on Saturdays and Sundays.
- AC4 Anything else has no rule. The price comes from the 55% one-year figure (PLOS ONE 2020) and says so.
- AC5 Chance of keeping = ((kept+1)/(chances+2)) ^ (chances left this season). Odds come from a fixed bookmaker ladder, longest 1000/1.
- AC6 A slip that differs from the sealed text is `pencilled` and shows both lines. Line endings alone are not pencil. A missing slip is `missing`.
- AC7 Settling: one broken chance loses; every chance passed and kept wins; otherwise still running. Today does not count until it is over.
- AC8 The house marks itself: favourite right or wrong per settled bet, plus Brier score.
