# Why don't UNC students go to tennis matches?

An independent student project by **Sibi Santharaam** (UNC '30). Not affiliated with UNC Athletics(yet).

![28 of 32 students surveyed had never been to a UNC tennis match](charts/00_headline.png)

**Watch the interviews (2.5 min):** https://youtube.com/shorts/GFbTPMHERys  
**Try Courtlight (live):** https://lebronjames2008.github.io/unc-tennis-attendance/  
**Slides (11 pages):** [slides/Courtlight_CSCG_deck.pdf](slides/Courtlight_CSCG_deck.pdf)

---

## The question

I played varsity tennis in high school and noticed something at UNC: almost nobody I knew had been to a tennis match, even though the women's team went 18–0 at home last season. I wanted to find out why, and what would actually change it.

## What I did

| Method | Who | When |
|---|---|---|
| Google Form survey | 32 UNC students (21 first-years, 11 upperclassmen or grad students) | Nov 29, 2026 |
| On-camera interviews | 16 first-years living in Hinton James | Nov 29, 2026 |

The survey asked how students hear about UNC sports, why they haven't gone to tennis matches, and what would make them go. Names were optional, no emails were collected, and no individual answers are published here.

## What I found

### 1. The biggest problem is awareness, not interest

![Reasons students haven't gone](charts/01_reasons.png)

**20 of 32 (63%)** said they didn't know when matches were. That was the top reason by far. In the interviews, 13 of 16 said some version of "I didn't even know UNC had tennis matches."

> "I didn't even know that UNC had tennis matches, to be honest."

The schedule is posted on GoHeels, but the information isn't reaching students.

### 2. Friends are the strongest reason to show up

![What would make students go](charts/02_what_would_help.png)

**28 of 32 (88%)** said going with friends would make them more likely to go. Only 2 said "no one to go with" was the reason they hadn't gone. So friends are less a reason people stay home and more the thing that gets them out the door. Free food or giveaways (69%) and reminders with an easy schedule (66%) came next.

> "For me it's a matter of who else is going, as opposed to the actual sport itself."

### 3. Instagram is where students hear about sports

![Where students hear about UNC sports](charts/03_channels.png)

Half of students (16 of 32) hear about UNC sports through Instagram or social media. Email and posters reached far fewer.

### 4. Most students aren't planning to go yet

![Likelihood to go this spring](charts/04_likelihood.png)

Only 4 of 32 rated themselves a 4 or 5 out of 5 for going this spring. The average was 2.3. There's a lot of room to grow.

### 5. The spring is the window

The official schedule shows why timing matters. This fall, UNC tennis had **14 events and only 1 at home** (the women's Kitty Harrison Invitational in September), because fall tennis is mostly individual tournaments on the road. Last spring, the teams played **31 home matches** at Chewning Tennis Center. Any plan to grow attendance has to be ready before the spring schedule is posted.

### Interview themes (16 interviews)

| Theme | Interviews that mentioned it |
|---|---|
| Never heard about matches or didn't know when they were | 13 |
| Would go with friends, or don't go because friends don't | 7 |
| Free stuff, giveaways, tickets or rewards points would help | 8 |
| Not interested in tennis or short on time | 7 |

Themes were coded by me from the interview transcripts. One interview can mention more than one theme.

## The solution

### Courtlight (live)

A live, mobile-friendly site that makes UNC tennis easy to find, plan and bring friends to.

- **Live schedule and results.** An automatic job reads the official GoHeels schedule every hour, so new matches, time changes and scores show up on their own.
- **Add to calendar** with a reminder 2 hours before.
- **"I'm going" and Invite friends** to send a match straight to a group chat.
- **Live stats and box scores** linked for every match.
- **Walking directions** from your dorm to the Chewning Tennis Center, UNC's home courts.
- **Other sports coming soon.**

The 2027 spring schedule isn't posted on GoHeels yet. Until it is, Courtlight shows this fall's tournaments and every result from last season, with a season picker and both teams' records. Spring matches will show up on their own as soon as GoHeels posts them.

### The plan around it

| Finding | Recommendation |
|---|---|
| 63% didn't know when matches were | Courtlight schedule and calendar reminders, plus QR posters in dorms that sign students up for reminders |
| 88% would go with friends | Bonus rewards points for groups of 3 or more who check in together |
| 69% want free food or giveaways | Giveaways for the first 100 students at selected home matches, shown on Courtlight |
| 50% hear about sports on Instagram | A weekly "match of the week" post and story countdown |
| 34% said the courts are hard to get to | Directions from each dorm, and a group walk from Hinton James before big matches |

### How to measure success

**Baseline:** 4 of 32 students surveyed (12.5%) have been to a UNC tennis match. Re-run the same survey after the spring season and compare.

- Student attendance at home matches compared with last season
- Calendar adds and invites sent from Courtlight
- Students checking in as groups of 3 or more

## Limitations

- **Small sample.** 32 survey responses and 16 interviews are a starting point, not a campus-wide study.
- **Not random.** The survey was shared through my own contacts, and 19 of 32 survey takers live in Hinton James.
- **The video shows highlights.** It includes 9 of the 16 interviews. Some students said tennis just isn't for them or that they don't have time, and those answers are counted in the numbers above.

## What's in this repo

| Folder | What it is |
|---|---|
| `charts/` | Survey charts |
| `slides/` | The presentation as a PDF |
| `docs/` | The Courtlight app (hosted with GitHub Pages) |
| `scripts/update_schedule.py` | Reads the official GoHeels schedule and results every hour |
| `.github/workflows/` | The hourly schedule update |

Built with help from Claude Code.
