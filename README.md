# Nick's Off-Season

**The shop is open: https://rsn-cavhj.sprites.app** (it may need a second to wake up)

[Watch the short demo](docs/demo.mp4), with Nick's voice.

![The board: 11/1 against taking Sundays off](docs/slip.png)

Santa already keeps a list of who was good. Christmas is over, so he has opened a betting shop with it.

You write a New Year's resolution on a slip. Nick counts how often you kept that same promise last year and gives you a price. Then he keeps the carbon copy, because it is very easy to edit "every week" into "most weeks" once January gets going.

Try it: press the big button, then soften the slip and hand it back. He puts the word you changed in lights.

![Caught: the word most, in lights](docs/caught.png)

You stake tinsel. It is not money and it never will be.

## Why I made it

I work on Sundays. GitHub's public calendar says I took 32 of 52 off in 2026. Nick offers 11/1 on me keeping all five Sundays this January, which is rude and correct.

| My promise | Last year | Price for January |
|---|---|---|
| take Sundays off | 32 of 52 | 11/1 |
| ship something every week | 48 of 51 | 2/5 |
| take weekends off | 62 of 104 days | 200/1 |

## How the price is made

1. Five promises can be counted from a public GitHub calendar: Sundays off, Saturdays off, weekends off, ship every week, ship every day.
2. Chance = ((kept + 1) / (chances + 2)) to the power of the chances left in January. The nearest rung on a bookmaker's ladder is the price.
3. Any other promise has no record, so it gets 1/8, the price of a stranger. That comes from a [study of New Year's resolutions](https://doi.org/10.1371/journal.pone.0234097), Table 3. On the last day of January it asked 1,062 people; 88.5% answered, and 88.8% of those said they were by and large sticking to it. The slip runs for January, so that is the row I use. In December 68.7% answered and 54.7% of those said so. People marked themselves, and the ones who had given up may simply not have answered, so 1/8 is probably generous.

A language model reads loose wording ("Sundays are for the sofa") and does the heckling. It never sets a price, a date or a result. A heckle with a digit in it is thrown away, so it cannot be mistaken for one.

## Is Nick any good?

I made him price every month of 2026 from February on, using only the days before it, then looked at what happened.

| Promise | Favourite was right | Brier score (0 is perfect, 0.25 is a coin toss) |
|---|---|---|
| Sundays off | 8 of 11 months | 0.238 |
| ship every week | 9 of 11 | 0.205 |
| weekends off | 10 of 11 | 0.091 |

So on Sundays he is barely better than a coin toss. In March he had me at 12/1 and I did it. This is one person's year, so don't read more into it.

## Where it lives

One Fly.io Sprite, asleep most of the time.

- A visitor wakes it. Two quiet minutes and it sleeps again. Slips are on disk, so they are still there afterwards.
- A Sprites automation wakes it every morning at 06:05 UTC. It compares each of my slips, a text file I can open and edit, with its sealed copy, settles what can be settled, and goes back to sleep.
- Connectors: Box as the ledger, Deepgram for Nick's voice, Gemini (as a custom API) for reading and heckling. The keys stay in the Sprites gateway. There are none in this repo or in the Sprite.

Box is the ledger, not a backup. One slip is one text file in a folder called Nick's Off-Season. Handing a slip back saves a new version of that file, and Nick checks what Box holds against his carbon. I can also go into Box and swap one of my own slips for a copy with a word changed; the book says "Pencil on the slip!" the next time it is opened.

The seal is a SHA-256 of the slip, kept on the Sprite and not next to the slip.

## Run it

Node 22 or newer. No packages to install.

```sh
node --test
node src/server.js      # http://localhost:8080
node src/round.js bet "take Sundays off" your-github-name
node src/round.js       # the morning round
```

Away from a Sprite there are no connectors, so Nick uses stock lines and has no voice. Prices work the same.

## Limits

- It counts days as GitHub's public calendar shows them. My logged-in view puts some contributions a day earlier or later.
- It treats each Sunday as independent of the last one. People aren't like that.
- A quiet calendar means nothing was pushed. You may have been working on paper.
- Only my three slips are settled each morning. A visitor's slip is priced and checked for pencil, not followed through January.
- Visitors never see the Box folder. If Box is down, a slip is checked from what you typed instead.
- The shop keeps the last 300 slips, including the public GitHub name typed on them. The files in Box have the promise and the price, not the name.

Written with Claude. MIT licence. The fonts in `public/fonts` (Chango, Barlow Condensed, Abril Fatface) are from Google Fonts under the SIL Open Font License.
