# Famous heists season (What If Bix + MarMila)

One heist = one video. Scripts: `episodes/heists/whatifbix/*.yaml` (English) and `episodes/heists/marmila/*.yaml` (French).
`format: short` = standalone vertical Short (~40 s): hook banner from frame 0, story, then a loop scene that repeats the
opening picture while the narrator asks the end question and says the subscribe line (spoken + animated SUBSCRIBE button).
`format: long` = 4–8 min video with intro sting, chapters and end screen.

```bash
node pipeline/heists.mjs check episodes/heists/whatifbix/wb-s01-world-cup-stolen.yaml   # TTS + timing + framing checks
node pipeline/heists.mjs build episodes/heists/whatifbix/wb-s01-world-cup-stolen.yaml   # -> out/heists/<id>/ (mp4, srt, cover/thumbnail, .txt, .json)
node pipeline/heist-pack.mjs posting/<folder> <id>... --schedule <id>=YYYY-MM-DD@HH:MM,...   # numbered files + posting-schedule.csv
```

New art for the season: backgrounds `museum`, `bank`, `vaultroom`; props `vault`, `painting` (generic art, `stolenAt` leaves an
empty frame), `gem`, `cash`, `policecar`, `train`, `armoredtruck`, `newspaper`, `vitrine`, `gavel`, `safeboxes`, `cctv`,
`routemap`, `trophy`.

Content rules: facts only from open sources (court records, major news archives, official police/museum statements), listed in
every description; "what if" parts clearly framed as imagination; nobody named as a culprit unless convicted (or self-confessed
on the record); no method detail that could help someone commit a crime.

Plan and posting schedule: [PLAN.md](PLAN.md). Samples for approval: [`posting/heists-samples/`](../../posting/heists-samples).
