[简体中文](README.md) | **English**

# Xael · 玄玖灵犀

> *The mystery of mysteries — the gate of all wonders.* (Laozi, Daodejing)
>
> Xuanjiu Lingxi · Xael.

**Traditional Chinese calendrics and mantic literature organised as a reproducible algorithm library: textual collation, rule reproduction and deterministic computation, all on the local machine — no lookup tables, no network, no third-party APIs.**

**Xael** is an algorithm library for traditional calendrics and mantic literature: public-domain classics are collated entry by entry, and the inferential rules they document are written as readable, testable, replaceable pure functions, with AI-engineering methods used for regression cross-checking and structured retrieval. Calendar, rules and interface are kept strictly apart — the calendar layer carries no mantic rules, the rule layer computes no calendar. It offers no fortune-telling, chart consultation, date selection or life-prediction service: every output is a deterministic computation of documented rules for a given input, with source and convention attached; entries without evidence are not produced, and school-dependent choices are declared in `docs/CALIBER-NOTES.md` so anyone can swap in their own conventions.

![Release Download](https://img.shields.io/github/downloads/ntars/Xael/total?style=flat-square)
[![Version](https://img.shields.io/badge/version-5.0.0-fb8500.svg?style=flat-square)](https://github.com/ntars/Xael/releases)
[![GitHub license](https://img.shields.io/github/license/ntars/Xael?style=flat-square)](./LICENSE)
[![GitHub Star](https://img.shields.io/github/stars/ntars/Xael?style=flat-square)](https://github.com/ntars/Xael/stargazers)
[![GitHub Fork](https://img.shields.io/github/forks/ntars/Xael?style=flat-square)](https://github.com/ntars/Xael/network/members)
![GitHub Repo size](https://img.shields.io/github/repo-size/ntars/Xael?style=flat-square&color=3cb371)
[![GitHub Repo Languages](https://img.shields.io/github/languages/top/ntars/Xael?style=flat-square)](https://github.com/ntars/Xael/search?l=javascript)

[![JavaScript](https://img.shields.io/badge/javascript-ES2015%2B-F7DF1E.svg?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![Dependencies](https://img.shields.io/badge/dependencies-zero-brightgreen.svg?style=flat-square&color=6da86a)](#)
[![Tests](https://img.shields.io/badge/tests-1449%20assertions-blue.svg?style=flat-square)](#)

[![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8.svg?style=flat-square)](#)

| | |
|---|---|
| Product | Xael (玄玖灵犀) |
| Version | 5.0.0 |
| Status | 5.0.0 rebuild complete: algorithms corrected clause by clause against the classical texts shipped in `refs-texts/`, naming scheme fully English; ~5.36M-case regression cross-check as baseline; PWA shell in place |
| Repository | <https://github.com/ntars/Xael> |
| Website | <https://x.ntars.cn/> |
| Targets | browser PWA (implemented) |
| License | Apache-2.0 (core & shared) / MIT (shells) |
| Runtime dependencies | none (pure JavaScript, no npm packages) |
| Size | 94 kernel modules, 22,378 lines (incl. self-built astronomical tables); 9 modules / 1,154 lines shared layer; 38 shell files |

---

## 1. Name and Positioning

> **仓库描述 / Description**：`玄玖灵犀 Xael：中国传统历法与术数文献的算法库——古籍校勘、规则复现、确定性演算与 AI 工具接入，全部在本机运行。 | Xael: an algorithm library for traditional Chinese calendrics and mantic literature — textual collation, rule reproduction, deterministic computation and AI tool integration, all running locally.`
>
> **话题标签 / Topics**（19 个，仅英文）： `almanac` `bazi` `calendar-conversion` `chinese-classics` `chinese-culture` `da-liuren` `digital-humanities` `ephemeris` `liuyao` `local-first` `lunar-calendar` `meihua-yishu` `offline-first` `pwa` `qimen-dunjia` `sexagenary-cycle` `solar-terms` `textual-research` `ziwei-doushu`


**Name.** 「玄玖」draws on 「玄之又玄」("the mystery of mysteries") and echoes the 玖 of the studio name 星玖; 「灵犀」refers to the rhinoceros horn said to join kindred minds — here, results that stay faithful to the original intent of the source texts.

**One-line positioning.** A local engineering project that turns Chinese calendrical and mantic literature into an algorithm library: rules drawn from public-domain classics, computations reproducible step by step, conventions auditable line by line.

**Three boundaries.**

1. **An algorithm library and textual engineering project, not a provider of any mantic service.** No readings, consultation, chart interpretation, date selection, fate alteration or decision advice. Every output is a computation of documented rules for a given input, with its source attached, and makes no claim about real-world events.
2. **A local program, not an online API.** No network, no third-party divination API, no upload of birth data. Working offline is a hard requirement.
3. **A collatable edition, not an unquestionable black box.** Every school choice lives in `docs/CALIBER-NOTES.md`; switching schools means changing one table.

---

## 2. Overview

### 2.1 Background

Divination software sits on two unsatisfying poles: closed commercial charting sites (opaque algorithms, undocumented conventions, no offline use) and scattered open scripts (single-purpose, no shared calendar base, impossible to audit). Anyone who wants to read, verify and modify seriously has almost no ground to stand on.

### 2.2 Problems addressed

1. **Calendar.** The Chinese lunisolar calendar needs true new moons and true solar terms. Table-driven code fails on boundary days — exactly where accuracy matters most (leap-month attribution, month change at the solar term). Any table-based implementation also fails around 1900 and in future years.
2. **Convention.** Zi Wei four transformations, Qi Men Dun Jia's *dingyuan* rule and Liu Ren's *fayong* chain each have competing schools; mixing them silently produces wrong charts. Without a declared convention, users cannot tell which school a result belongs to.
3. **Verifiability.** A result without a stated basis cannot be checked. A conclusion that cannot be traced to source text is a claim, not a testable inference.

### 2.3 Core approach

Strict layering:

| Layer | Location | Responsibility | Explicitly not |
|---|---|---|---|
| Calendar | `src/core/calendar/` | Solar longitude, true new moons and solar-term instants from astronomical series in real time | No mantic rules |
| Rules | `src/core/four-pillars/`, `purple-star/`, `mystic-gates/`, etc. | Consume only normalized sexagenary and term data | Never computes the calendar |
| Shells | site root | Interaction and rendering | No algorithms |

Pipeline: Gregorian → Julian Day → solar longitude (truncated VSOP87 series + nutation / aberration / ΔT) → true new moon (the Shou Xing precision table `SHUO_KB` before 1985, series after) → month from the new-moon day → leap month inserted between two winter solstices when a month contains no principal term.

### 2.4 Use cases

- Digitisation, textual collation and terminology research on classical texts;
- Algorithmic reproduction, teaching demonstrations and result verification for calendrical and mantic rules;
- Developer integration (calendar conversion, sexagenary and solar-term data, structured text retrieval);
- AI tool integration (CLI / MCP / skill package) exposing the above as callable tools.

### 2.5 Non-goals

- No fortune-telling, chart reading, compatibility matching, date selection, naming or fate-alteration service or advice of any kind.
- No accuracy claims about prediction: results follow a stated convention; they are not assertions about the future.
- No consultation or interpretation: no human service, no master endorsement, no paid channel.
- No cloud account: no user system, no history sync.
- No items lacking textual basis: omission over invention.

---

## 3. Core Features

Search is the single entry point: type a sentence into the search capsule on the home page, and trigger words match by "longest first, ties listed side by side". Entries that need birth data require it; time-based entries default to the current moment when no time is given.

The 22 items below are the textual categories and rule sets the library covers, each tied to inferential passages in the source texts. They are callable algorithm entries, not a service menu, and they do not constitute a judgement about any person.

### 3.1 Calendar and almanac

| Function | Input | Output |
|---|---|---|
| Almanac | Date (defaults to today) | Gregorian / lunar / sexagenary, value star, yellow-black path, 28 mansions, clashes, Peng Zu taboos, foetal deity, auspicious and inauspicious activities, auspicious and baleful deities |
| Lunar conversion | Date (defaults to today) | Lunar month and day, leap month, solar term, zodiac animal |

### 3.2 Four Pillars (deterministic derivation)

| Function | Input | Output |
|---|---|---|
| Four Pillars | Birth data | Four pillars, ten gods, hidden stems, na yin, void, foetal origin, five-element distribution |
| Pattern analysis | Birth data | Month command, month-command ten god, exposed stems, pattern name, strength score with basis |
| Symbolic stars | Birth data | Tian Yi noble, Wen Chang, peach blossom, post horse, canopy, general star, yang blade, lu spirit, void, solitary stars, red luan and heavenly joy, heavenly and monthly virtue, etc. (each with its derivation stated) |
| Luck cycles | Birth data | Forward/reverse direction, starting age (three days per year), eight major cycles, two parallel minor-cycle methods, ten-year annual cycles with Tai Sui relations |

### 3.3 Zi Wei Dou Shu

| Function | Input | Output |
|---|---|---|
| Zi Wei chart | Birth data | Twelve palaces, five-element bureau, life and body palaces, fourteen major stars, auxiliary stars, major limits, palace readings (168 original entries from the *Complete Book of Zi Wei Dou Shu*) |
| Four transformations | Birth data | Birth-year transformations, transformed star palace placement, full ten-stem transformation table |

### 3.4 Qi Men Dun Jia (seven branches)

| Function | Input | Output |
|---|---|---|
| Hour chart | Date and time | Hour-based rotating plate, *chai-bu* ju determination: ju number, xun head, value talisman and value envoy, nine-palace heaven and earth plates, nine stars, eight gates, eight spirits |
| Day chart | Date | 180-day one-yuan rotation: ju number, value talisman and envoy, nine-palace layout |
| Quarter chart | Date and time | 50 quarters per double-hour, quarter sexagenary, quarter index, day-chart layout |
| Bao Jian day chart | Date | Gates from the day branch, stars from the day stem, eight-palace gate-star layout, day-chart comparison |
| Year and month charts | Date | Year ju with yin-yang dun, month ju by 8-ju recursion from the first lunar month |
| Flying plate | Date and time | Flying-plate nine-palace movement, central palace not hosted, heavenly bird listed separately |
| Pattern detection | Date and time | Ten-stem interaction patterns such as Azure Dragon Turning Its Head and Flying Bird Diving into the Nest; five-inauspicious hours |

### 3.5 Liu Yao casting

| Function | Input | Output |
|---|---|---|
| Hexagram casting | Date and time / coins | Original and changed hexagrams, eight-palace generation and response, Jing Fang stem assignment, six relatives and six spirits, void, month breach and day clash; category readings (wealth, litigation, illness, travel, fame, marriage) quoting the *Golden Chapters* sentence by sentence |
| Strength analysis | Date and time | Month and day establishment relations, flourishing / strong / balanced / resting / confined states, month breach, void and hidden movement markers |

### 3.6 Mei Hua Yi Shu

| Function | Input | Output |
|---|---|---|
| Plum blossom chart | Date and time | Original, nuclear and changed hexagrams, body-use generation and restriction, plus the *Zhou Yi* judgement, image text and moving-line text (posterior casting uses both line text and judgement) |

### 3.7 Feng Shui

| Function | Input | Output |
|---|---|---|
| Life gua | Birth year + sex | Life gua, eight wandering stars and eight-direction fortune |
| Flying stars | Date and time | Year / month / day / hour four-layer purple-white stars, three-yuan nine-period system |

### 3.8 Da Liu Ren

| Function | Input | Output |
|---|---|---|
| Liu Ren chart | Date and time | Monthly general, heaven and earth plates, four lessons, nine-gate usage, three transmissions, heavenly generals |
| Bi Fa analysis | Date and time | Structured three transmissions and four lessons, Bi Fa item detection (95 of 100 decidable; the other 5 are reading methodology with no plate criterion) |

**22 functions in total**, covering eight categories.

---

## 4. Core Characteristics

All seven are reproducible and verifiable. Each gives the name, the value, the implementation, the difference from common approaches, and the supporting evidence.

### Highlight 1: The calendar is recomputed bottom-up, no almanac table

- **Name**: Real-time new-moon computation from astronomical series.
- **Value**: Solves "always wrong on boundary days". Leap-month attribution and month change both fall on new-moon and solar-term instants, exactly where tables are weakest — and the error propagates to every downstream module.
- **Implementation**: Gregorian → Julian Day → solar longitude (truncated VSOP87 + nutation / aberration / ΔT) → true new moon (Shou Xing precision table `SHUO_KB` before 1985, series after) → month from the new-moon day → leap month between two winter solstices when a month has no principal term.
- **Differentiation**: Common open-source implementations embed an almanac table (or depend on a third-party package), fail outside its coverage, and cannot answer "why is this the first day of a leap month". Here every intermediate quantity can be printed.
- **Evidence**: Solar terms accurate to the second — 3,576 terms from 1901 to 2049 compared against a high-precision reference: mean deviation 0 s, p99 = 1 s, maximum 60 s, all dates identical. Leap months all correct: 2004 and 2023 leap second month, 2020 leap fourth month, 1984 leap tenth month, 1903 leap fifth month, plus 1914 new-moon days from an older era; 1985 correctly has no leap month (first day of the first month = 20 February).

### Highlight 2: All algorithms self-implemented, zero embedded third-party code

- **Name**: Zero embedded dependencies in the core.
- **Value**: Solves "I don't know where this result comes from". An embedded third-party distribution means an area of the core that cannot be audited or corrected against source texts.
- **Implementation**: Before the 5.0.0 rebuild the core embedded third-party calendar and Zi Wei packages; the rebuild **removed all of them**. Lunar calendar, sexagenary, solar terms, Zi Wei star placement, Qi Men, Liu Ren, Liu Yao, Mei Hua and flying stars are all independently implemented across 94 files and 22,378 lines.
- **Differentiation**: Most open-source projects treat "integrating many libraries" as proof of capability; this project does the opposite — **dependency count is a liability, not an asset**. Projects consulted are declared item by item in NOTICE; only ideas and rules were referenced, never code or data.
- **Evidence**: `package.json` has an empty `dependencies`; all 1,449 assertions in `npm test` are implemented inside this repository with no test framework.

### Highlight 3: Algorithms follow the source texts, with a 5.36 million case regression

- **Name**: Correction mechanism anchored in primary texts.
- **Value**: Solves the circular reasoning of "taking an existing implementation as the standard". Treating a popular program's output as ground truth inherits and amplifies its errors.
- **Implementation**: **Correctness follows the texts, never an existing implementation.** Wherever one of the 20 public-domain classics in the repository is explicit, the code is judged by the original wording:

| Item | Basis for change |
|---|---|
| Body strength | Changed to the three factors of season, place and force from *Di Tian Sui* |
| Support/restrain direction | Changed to "the strong are restrained" from *Zi Ping Zhen Quan* |
| Pattern-school useful god | Added forward and reverse application |
| Tian Yi / Wen Chang / Yang Blade / Gu Luan / Si Fei | Corrected per *San Ming Tong Hui* |
| Climate adjustment | 13 entries revised item by item against *Qiong Tong Bao Jian* |
| Hidden stems in the snake branch | Changed to 丙戊庚 |
| Na Yin | Changed to "gold in sand" |
| Special patterns | Judged from the original text of *Di Tian Sui* on solitary images and forward/reverse |
| Qi Men | Added "hour stem entering the tomb" and layered "three wonders meeting auspicious gates / three wonders obtaining envoys" |

- **Differentiation**: Items absent from the texts (Tai Ji noble, golden chariot, red beauty) are honestly marked "unverified" rather than dressed up as sourced. Per-item provenance is in the "Textual corrections" section of `docs/CALIBER-NOTES.md`; the evidence-strength table for all 22 functions is in `docs/EVIDENCE-MAP.md` (three tiers: direct textual proof / structural consistency / outside-corpus convention).
- **Evidence**: A full regression across every date from 1901 to 2100 × twelve double-hours proves the rebuild introduced none: Four Pillars 876,588 cases, luck cycles 1,753,176, Zi Wei 1,779,456, Qi Men family 876,588, almanac and lunar conversion across 73,049 days with all fields, eight mansions 596 — about 5.36 million cases. Per-item records in `docs/COMPARISON-REPORT.md`.

### Highlight 4: Conventions made explicit, disagreements named

- **Name**: Single source for conventions.
- **Value**: Solves "one chart, two answers". School disagreement is not a defect; failing to declare it is.
- **Implementation**: Zi Wei leap-month attribution (the fifteenth is counted in the current month), four transformations following the Zhongzhou mainstream, Qi Men using *chai-bu* ju determination, Liu Ren day/night noble taking the mao-to-shen span, quarter charts using ten quarters per double-hour (twelve minutes each) — each is written in `docs/CALIBER-NOTES.md` with a note on how other schools do it.
- **Differentiation**: Common practice scatters conventions through code comments and forgets one when changing another. Here conventions are collected into one table: **changing a convention means changing one table**, with no hidden logic.
- **Evidence**: `npm run check:cites` audits textual citations, resolving every "book · chapter" reference back to the base text in `refs-texts/` and failing on anything unresolvable.

### Highlight 5: Large features split into small modules

- **Name**: Module boundaries by branch.
- **Value**: Solves "one file of two thousand lines, afraid to touch anything".
- **Implementation**: Qi Men is split by branch under `src/core/mystic-gates/` — `hour-chart.js`, `day-chart.js`, `quarter-chart.js`, `mirror-chart.js`, `year-month-chart.js`, `flying-chart.js`, `patterns.js`. Liu Ren lives under `src/core/six-ren/` — `tables.js`, `three-transmissions.js`, `heavenly-generals.js`, `bifa.js`, `chart.js`.
- **Differentiation**: Split by textual category rather than technical layer, so each file has one responsibility and can be tested alone.
- **Evidence**: Every module has corresponding assertions; `tests/core.test.js` alone holds 1,207.

### Highlight 6: One core, one shell

- **Name**: The core is shell-agnostic.
- **Value**: Solves the problem of separate algorithm copies on each target diverging.
- **Implementation**: The PWA ships ESM directly at the site root (`tools/build-web.js`).
- **Differentiation**: Artefact consistency is verified file by file by `npm run check` — not "trusting they match" but checking on every build.
- **Evidence**: `npm run check` runs nine pre-release self-checks including per-file artefact comparison.

### Highlight 7: Deployable as-is, the web build lives at the repository root

- **Name**: Zero-configuration deployment.
- **Value**: Solves "clone it and then figure out the build directory".
- **Implementation**: `npm run build:web` emits `index.html`, `static/`, `core/` and `shared/` to the repository root.
- **Differentiation**: Static hosts such as EdgeOne connect to the repository and deploy automatically, with no build command or output directory to configure.
- **Evidence**: <https://x.ntars.cn/> is served directly from the repository root.

---

## 5. Design Details and Engineering Trade-offs

### 5.1 Input normalisation: nine formats converge on one chart

`src/core/features/normalizer.js` handles the following so that `1990年6月15日`, `1990-6-15`, `1990.6.15`, `1990/6/15`, `15/6/1990`, `19900615`, a zero-width-contaminated string, full-width digits and Chinese numerals all yield the same chart:

| Item | Approach | Why it must be handled |
|---|---|---|
| Zero-width and BOM | Stripped outright | Dates copied from web pages often carry invisible zero-width characters that break parsing |
| Full-width and fancy digits | Full-width converted to half-width; superscripts and subscripts normalised | Full-width digits are extremely common with Chinese input methods |
| English months | `Jan` / `January` etc. converted to numbers | Users copy from English material |
| Chinese numerals | Converted to Arabic, **but 60-plus function words are placeholder-protected** | The digits inside 「排八字」or「三奇」are function words; converting them breaks matching |
| Separators | `年/月/日`, `-`, `.`, `/`, space unified | Too many formats to branch on individually |
| Digit-run splitting | Split by 14/12/8-digit date-time, 6-digit YYMMDD, reversed D-M-Y, date followed by HHMM, isolated MMDD; **9–11 digits treated as an ID number and never split** | 19900615 is a date; 440101199006151234 is an ID. Length is the only reliable discriminator |

### 5.2 Boundaries between defaults and refusals

- A missing double-hour defaults to 14:00: fate functions need four pillars, and defaulting to the eighth double-hour beats failing, since most users do not know their birth hour.
- Fate functions without birth data return one of four refusal codes (`need_birth` / `invalid_lunar` / `invalid_pillar` / `invalid_solar`) and prompt in place; nothing is guessed.
- Query functions (today's almanac, lunar conversion) are not gated on birth data: checking today does not require knowing your own birthday.

### 5.3 Three result-page branches

| Branch | Trigger | Layout |
|---|---|---|
| Single algorithm | One sentence matches one function | Single column |
| Multiple matches | Several functions matched (e.g. "BaZi ZiWei") | Each section `{title, text}` side by side |
| Full chart set | Birth data only, no function name | Seven grouped categories |

Uniform two-column "label: value" layout, with long values wrapping automatically.

### 5.4 Three storage promises

1. **Reads never throw**: any storage read failure returns a default rather than letting an exception reach the interface.
2. **Missing keys get defaults**: never `undefined`.
3. **Only this project's prefix is cleared** (`xael_`): clearing cache never deletes another app's data on the same origin.

1 MB cap; on overflow the oldest entries are evicted first, never failing silently.

### 5.5 Error guard

Only `window`'s `error` and `unhandledrejection` are observed, under three rules:

- **Never swallow**: logged and still visible in the console;
- **Never leak stack traces**: reports contain no file paths or call stacks;
- **Rate-limited**: the same error is reported once per 60 seconds, so a loop cannot flood.

### 5.6 Three-tier offline fallback

Service Worker request order: network → cache → offline page. `404.html` makes zero external requests — an offline page that pulls from a CDN cannot itself open while offline.

### 5.7 Visual and unit discipline

- Light/dark themes cross-fade over 320 ms, manual preference overriding system;
- Four responsive bands: <360 px full width, 360–767 design width, 768–1023 centred at 640, ≥1024 centred at 720, font sizes constant;
- Units are always px / rem, **never rpx**;
- Splash holds 1.2 s then a 400 ms scale hand-off; press feedback 120 ms; dialogs play first then dismiss;
- Image export mirrors the result layout at 2×, auto-paginating beyond 4096 pt with "(continued)" and "page i of n" markers.

---

## 6. Technology Stack and Dependencies

### 6.1 Runtime dependencies

**None.** Zero npm dependencies, ECMAScript 2015+ only.

### 6.2 Development and test dependencies

| Tool | Version | Copyright holder | License | Address | Purpose | Modified |
|---|---|---|---|---|---|---|
| Node.js | ≥ 18 | OpenJS Foundation | MIT | <https://nodejs.org/> | Running tests and build scripts | No |

Tests are self-written assertions with no framework, run through `tests/run.js`:

| File | Assertions |
|---|---|
| `tests/core.test.js` | 1,198 |
| `tests/calendar.test.js` | 158 |
| `tests/geomancy.test.js` | 48 |
| `tests/tolerance.test.js` | 31 |
| `tests/ai-entry.test.js` | 14 |
| **Total** | **1,449** |

### 6.3 Projects consulted (ideas only, no code copied)

| Project | Copyright holder | License | Address | What was consulted |
|---|---|---|---|---|
| lunar-javascript | 6tail | MIT | <https://github.com/6tail/lunar-javascript> | API organisation for lunar / sexagenary / solar terms; day change at the zi hour and year change at spring begins |
| iztro | Sylar Long | MIT | <https://github.com/SylarLong/iztro> | Zi Wei star placement order, leap-month attribution (convention reference and result comparison only) |
| 《万年历算法》reverse-engineering material | Anonymous (circulated online) | No explicit license | — | Function partitioning only; source code and embedded data never used |

Additionally: the astronomical series theory comes from Jean Meeus, *Astronomical Algorithms*, 2nd edition (algorithmic ideas are not copyrightable and the implementation here is independent); statutory holiday data was entered manually from State Council announcements.

### 6.4 Indirect dependencies

**None.** No transitive dependencies exist.

---

## 7. Installation and Deployment

### 7.1 Local clone

```bash
git clone https://github.com/ntars/Xael.git
cd Xael
npm test          # 1,449 assertions
npm run build     # web build (repo root)
npm run check     # nine pre-release self-checks
npm run check:cites # citation audit (every "book · chapter" resolved against refs-texts/)
```

### 7.2 Deploying the web build

After `npm run build:web` the repository root is a complete static site; in environments without npm, run `node tools/build-web.js` instead for the same output. A static host connecting to this repository deploys automatically with no build command. See `docs/DEPLOY.md`.

The new Literature Workbench site is built with `node tools/build-site.js` into `dist/site/`, with the design specification in `docs/SITE-DESIGN.md`. It sits alongside the root PWA and does not overwrite the existing deployment.

---

## 8. Quick Start

### 8.1 As a library

```javascript
// 1. Lunar conversion (astronomical new moon, no table)
import { solarToLunisolar } from './src/core/calendar/lunisolar.js';
solarToLunisolar(2004, 3, 21);
// { m: 2, d: 1, isLeap: true, monthName: '闰二月', dayName: '初一', text: '闰二月初一' }

// 2. Four pillars
import { fourPillarsChart } from './src/core/four-pillars/chart.js';
fourPillarsChart({ y: 2024, m: 2, d: 10, h: 12 }).pillars;
// 甲辰 丙寅 甲辰 庚午

// 3. Almanac
import { almanacDaily } from './src/core/almanac/daily.js';
almanacDaily(2024, 2, 10).宜;

// 4. One sentence through the search chain (the same entry point the UI uses)
import { analyze } from './src/core/features/analyzer.js';
await analyze('排奇门 2024年12月21日 12点');
```

### 8.2 Command line

```bash
npm link                                  # afterwards the short command xael is available
xael ask "排八字 1990年6月15日 10点 男"
xael ask "今日宜忌" --text
xael list
xael schema
xael version
```

### 8.3 MCP (stdio)

`mcp/server.js` exposes three tools: `xael_analyze`, `xael_list_features` and `xael_schema`. JSON-RPC 2.0 framed by line, consumed as a subprocess by clients such as Claude Desktop and Cursor.

### 8.4 Skill card and expert pack

| Form | Entry | Purpose |
|---|---|---|
| Skill | `skills/xael/SKILL.md` | AI skill card: when to call, how to format input, how to handle the seven `status` values |
| Expert pack | `experts/xael/5.0.0/` | Expert identity card `agents/xael-charting-expert.md` (chart + plain-language reading + textual basis as a three-part method) |

**Contract**: every form shares one layer, `bin/xael-api.js` (`xael/analysis@1`), so command line and MCP output are necessarily identical.

The seven `status` values: `ok` / `need_birth` / `invalid_lunar` / `invalid_pillar` / `invalid_solar` / `refused` / `rejected`; on multiple matches, `sections` provides `{title, text}` per section. Smoke coverage is in `tests/ai-entry.test.js` (14 assertions).

---

## 9. Configuration

There is no runtime configuration file. Adjustable items fall into two classes.

### 9.1 Build-time switches (environment variables)

| Variable | Effect | Default |
|---|---|---|
| `XAEL_BUILD_TARGET` | Build target (`web` / `mp` / `uni`) | Determined by script argument |
| `XAEL_STRICT` | Strict mode: abort the build on any failed assertion | On |

### 9.2 Convention tables (how to switch schools)

School choices are collected in `docs/CALIBER-NOTES.md` and the corresponding module constant tables. Switching schools means changing one table, not the logic:

| Convention | Current value | How to switch |
|---|---|---|
| Zi Wei leap-month attribution | Fifteenth counted in the current month | Change the leap-month constant in `purple-star/chart.js` |
| Four transformations | Zhongzhou mainstream | Change the ten-stem transformation table in `purple-star/transformations.js` |
| Qi Men ju determination | *Chai-bu* | Change the ju function in `mystic-gates/hour-chart.js` |
| Liu Ren day/night noble | Mao through shen | Change the day/night boundary in `six-ren/heavenly-generals.js` |
| Quarter system | Ten quarters per double-hour (12 min each) | Change the quarter constant in `mystic-gates/quarter-chart.js` |

Changing a convention requires updating `docs/CALIBER-NOTES.md`, and `npm run check` verifies consistency.

---

## 10. API and Module Reference

| Module | Source | Main exports |
|---|---|---|
| calendar/julian | `src/core/calendar/julian.js` | `solarToJdn` / `jdnToSolar` / `dayNo` / `fromDayNo` / `weekday` |
| calendar/solar-terms | `src/core/calendar/solar-terms.js` | `solarTermsTable` / `prevSolarTerm` / `nextSolarTerm` / `prevSolarTermAt` / `nextSolarTermAt` |
| calendar/lunisolar | `src/core/calendar/lunisolar.js` | `solarToLunisolar` / `lunisolarToSolar` / `lunarYearStructure` / `lunarDayText` |
| calendar/sexagenary | `src/core/calendar/sexagenary.js` | `daySexagenary` / `monthSexagenary` / `yearSexagenary` / `hourSexagenary` / `effectiveDay` / `zodiacSign` |
| almanac/daily | `src/core/almanac/daily.js` | `almanacDaily` / `monthView` / `jieqiAround` |
| four-pillars | `src/core/four-pillars/{chart,patterns,symbolic-stars,luck-cycles,luck-judgement,year-lord,minor-cycles,yong-shen,month-command}.js` | `fourPillarsChart` / `chartPatternsOf` / `symbolicStarsOf` / `luckCyclesOf` / `luckJudgementOf` / `yearLordOf` / `minorCyclesOf` / `threeSchoolsOf` / `monthCommandOf` |
| purple-star | `src/core/purple-star/{chart,transformations,readings}.js` | `purpleStarChart` / `transformationsOf` / `purpleStarReadingsOf` |
| mystic-gates | `src/core/mystic-gates/{hour-chart,day-chart,quarter-chart,year-month-chart,flying-chart,mirror-chart,patterns}.js` | `mysticGatesHourChart` / `mysticGatesDayChart` / `mysticGatesQuarterChart` / `mysticGatesYearChart` / `mysticGatesMonthChart` / `mysticGatesFlyingChart` / `mysticGatesMirrorChart` / `mysticGatesPatternsOf` |
| six-ren | `src/core/six-ren/{chart,bifa,detail,extra-lessons,nian-ming}.js` | `sixRenChart` / `sixRenBifaOf` / `yingqiOf` / `extraLessonsOf` / `nianMingVerdicts` |
| six-lines | `src/core/six-lines/{cast,strength,timing,void,golden-chapters}.js` | `sixLinesCast` / `sixLinesStrengthOf` / `sixLinesTimingOf` / `voidVerdict` / `goldenVerdictsOf` |
| plum-blossom / geomancy | `src/core/plum-blossom/chart.js`, `src/core/geomancy/{eight-mansions,flying-stars}.js` | `plumBlossomChart` / `eightMansionsChart` / `flyingStarsChart` |
| features | `src/core/features/{registry,analyzer}.js` | `FEATURES` / `matchAll` / `catalog` / `analyze` |

**Uniform return contract**: every chart function returns a plain data object containing no prose; the reading layer is provided separately by the `readings` family. One chart can therefore be rendered in different languages and at different levels of detail.

---

## 11. Repository Layout

```
Xael/
├── src/core/                    # Core: 94 modules, 22,378 lines
│   ├── calendar/                # Calendar layer: Julian day, solar terms, lunar, sexagenary
│   ├── almanac/                 # Almanac
│   ├── four-pillars/            # Four Pillars
│   ├── purple-star/             # Zi Wei Dou Shu
│   ├── mystic-gates/            # Qi Men Dun Jia (seven branches)
│   ├── six-lines/               # Liu Yao
│   ├── six-ren/                 # Da Liu Ren
│   ├── plum-blossom/            # Mei Hua Yi Shu
│   ├── geomancy/                # Eight mansions and flying stars
│   ├── features/                # Search and normalisation
│   └── common/                  # Shared utilities
├── shared/                      # Shared layer: 9 modules, 1,154 lines
├── bin/                         # CLI: xael.js / xael-api.js
├── mcp/                         # MCP server: server.js
├── skills/xael/                 # AI skill card
├── experts/xael/5.0.0/          # Expert pack
├── tests/                       # 1,449 assertions
├── tools/                       # Build and check scripts
├── docs/                        # CALIBER-NOTES / EVIDENCE-MAP / COMPARISON-REPORT / DEPLOY
├── refs-texts/                  # Base texts of 20 public-domain classics
├── static/                      # Static assets
├── index.html                   # Web entry (build artefact, at repo root)
├── sw.js                        # Service Worker
├── 404.html / offline.html      # Offline fallbacks
└── package.json
```

The web shell totals 23 files and contains no algorithms.

---

## 12. Performance

The calendar is pure arithmetic with no I/O and no network. Measured (Node 24, M1):

| Operation | Time |
|---|---|
| Single lunar conversion | < 5 ms |
| Four Pillars chart | < 1 ms |
| Qi Men / Liu Ren chart | < 2 ms |

Artefact sizes:

| Form | Size |
|---|---|
| Web build | 425 KB |

Both are acceptable for first paint. After first load the Service Worker caches them, so subsequent opens skip the network.

---

## 13. Security and Privacy

| Dimension | Approach |
|---|---|
| Network | The core makes no network requests |
| Filesystem | No filesystem reads (holiday data is compiled into source) |
| User information | Nothing collected; no tracking, no analytics |
| Birth data | Computed only by pure functions, stored locally, clearable only under this project's prefix, never uploaded or stored server-side |
| Shells | Load only the site's own static assets; no third-party CDN |
| Error reporting | No stack traces, no file paths |

**Working offline is a hard requirement**: any new feature needing network must ship an offline fallback path, or it is not merged.

---

## 14. Compatibility

| Environment | Status | Notes |
|---|---|---|
| Node ≥ 18 | ✅ Runs directly | Tests and build scripts |
| Modern browsers | ✅ Runs directly | ES2015+, no polyfill |
| Legacy browsers (IE etc.) | ❌ Unsupported | ES2015+ syntax is used; no fallback provided |

---

## 15. Known Issues and Limitations

1. **One school chosen where disagreement is wide**: quarter charts, Bao Jian day charts, year and month charts and flying plates have strongly divergent schools; one is chosen and stated, with no guarantee of matching commercial software.
2. **95 of the 100 Bi Fa items are decidable**: the other 5 (93/97/98/99/100) are methodology for reading a lesson with no independent plate criterion, so they are catalogued but not judged; item 56 requires the querent's life branch to be supplied.
3. **Qi Men patterns limited to ten-stem interactions**: undetected patterns are simply not generated — omission over invention.
4. **Holiday data has a cutoff**: current through the 2026 State Council announcement; later years require a source update.
5. **Second-level differences from the official astronomical almanac**: irrelevant to mantic computation, but unsuitable for astronomical observation.
6. **Unverified textual items**: Tai Ji noble, golden chariot and red beauty have no textual source and are marked "unverified" rather than dressed up as sourced.

---

## 16. Changelog

`CHANGELOG.md` in this repository records only major versions; details are in the git history.

**Current version 5.0.0** (rebuild complete):

- Removed every embedded third-party calendar and Zi Wei package from the core; now fully self-implemented (94 files, 22,378 lines);
- Algorithms corrected clause by clause against the 20 public-domain classics in the repository, with per-item provenance in `docs/CALIBER-NOTES.md`;
- Naming throughout converted to English;
- A regression baseline of about 5.36 million cases established (`docs/COMPARISON-REPORT.md`);
- Web shell completed;
- Four AI host integrations added: command line, MCP, skill card and expert pack.

Historical versions and per-item changes are in [GitHub Releases](https://github.com/ntars/Xael/releases).

---

## 17. Roadmap

Ordered by dependency; each item is a prerequisite for the next.

1. **Complete the Bi Fa items and more Qi Men patterns.** Each needs an explicit condition and textual source — items without provenance do not enter the code.
2. **Extend Liu Yao with a symbolic-star layer and month/day weighting for six-relative strength.** Current strength judgement is coarse; month and day weighting needs refinement per *Zeng Shan Bu Yi*.
3. **Website content and documentation site.** <https://x.ntars.cn/> is currently a single page and needs splitting into a searchable site by category.
4. **Converge the three solar-term boundary cases as the astronomical series is refined.** These three come from series truncation and are second-level differences.

---

## 18. Contributing

### 18.1 Two rules

1. **A convention change must update `docs/CALIBER-NOTES.md`.** Changing the table without the document creates a second source of truth.
2. **Calendar boundary behaviour must have test assertions.** Leap months, solar-term transitions and year boundaries are where errors concentrate; changes without assertions are not merged.

### 18.2 Pre-submit checks

```bash
npm test            # 1,449 assertions
npm run check       # nine pre-release self-checks
npm run check:cites # citation audit
npm run audit:invariants
npm run check:refs
npm run check:readings
```

### 18.3 Filing an issue

- **Convention challenge**: include the textual basis (book, chapter, original wording). "This is wrong" without a source is not accepted.
- **Bug report**: include reproducible input and expected output. For calendar issues, give the exact date and the expected lunar date or solar term.
- **Feature request**: state which school it belongs to and which text it rests on.

### 18.4 Contact

| Channel | Address |
|---|---|
| Website | <https://x.ntars.cn/> |
| Repository | <https://github.com/ntars/Xael> |
| Issues | <https://github.com/ntars/Xael/issues> |
| Email | <ntars@qq.com> · <ntarsx@163.com> |

---

## 19. Copyright and License

Copyright (c) 2024–2026 Ntarstudio（星玖工作室）

This project is licensed per directory, using **only Apache License 2.0 and MIT** — both permissive. Full texts live in [LICENSE](LICENSE) (Apache-2.0) and [LICENSE-MIT](LICENSE-MIT) (MIT); the layer map is in [LICENSING.md](LICENSING.md).

| Path | License |
|---|---|
| `src/core/` `src/shared/` `mcp/` `experts/` | Apache-2.0 |
| `src/shells/` `bin/` `tools/` `tests/` | MIT |
| `refs-texts/` `material/`, brand and UI | All rights reserved |

Both licenses allow commercial use, modification, closed-source distribution and sublicensing — **no copyleft**. Your derivative work does not have to be open-sourced. Just keep the copyright notice, the license texts and [NOTICE](NOTICE) when redistributing. Apache-2.0 additionally grants an express patent license (Section 3), so the algorithms carry no patent landmines.

**Trademarks.** The names and marks 「星玖工作室」, 「Ntarstudio」, 「玄玖灵犀」 and 「Xael」 belong to Ntarstudio. The code licenses grant copyright permissions only, not trademark rights. Derivative works must not imply they are produced or endorsed by Ntarstudio.

**No warranty.** This program is provided "as is", without any express or implied warranty. All outputs belong to the study of traditional culture and texts, and constitute no advice, service or conclusion about real-world events.

---

## 20. NOTICE and Open-Source Compliance

There are no third-party runtime dependencies. The following are listed item by item in [NOTICE](NOTICE):

- Projects consulted (lunar-javascript, iztro, the 《万年历算法》 reverse-engineering material);
- The source of the astronomical algorithm theory (Jean Meeus, *Astronomical Algorithms*, 2nd edition);
- Holiday data source (State Council announcements);
- Bibliographic details and editions of the 20 public-domain classics held in the repository.

**Any new third-party component must be registered in that table (name, version, copyright holder, license, address, purpose, whether modified) before the code is merged.** Registration is not a formality: where a license cannot be confirmed, mark it "unconfirmed" and hold the merge rather than assuming or inventing.
---

Ntarstudio · <https://www.ntars.cn/>

---

## Appendix A. Algorithm Reference

This chapter introduces the eight categories and 22 functions one by one. Each entry gives five things: **which chapter of which text it rests on**, **how the algorithm computes**, **what results it produces**, **how school disagreements are handled**, and **which evidence tier it sits in**.

The three tiers come first; later entries only cite the tier.

| Tier | Meaning | How it is enforced |
|---|---|---|
| **A Direct textual proof** | The rule and the reading can both be found in the base text shipped in `refs-texts/` | Enforced by `npm run check:cites` (chapter titles traceable) and `npm run check:readings` (every clause of a reading traceable) |
| **B Structurally self-consistent** | The text gives the structural relation, but the text itself says the absolute starting point "cannot be investigated" | Output states "structurally self-consistent, anchor unverifiable" |
| **C Outside corpus / conventional** | Absent from the 20 texts in the repository; taken from modern compilations or common mnemonics | Output and documentation are marked "outside corpus", "modern compilation" or "unverified" |

**The 20 base texts** in `refs-texts/` (all public domain): *Zhou Yi*, *Yuan Hai Zi Ping*, *Di Tian Sui*, *Zi Ping Zhen Quan*, *San Ming Tong Hui*, *Qiong Tong Bao Jian*, *Zi Wei Dou Shu Quan Shu* (two editions), *Qi Men Dun Jia Tong Zong*, *Qi Men Bao Jian*, *Dun Jia Yan Yi*, *Liu Ren Da Quan*, *Da Liu Ren Zhi Nan*, *Ren Gui*, *Bi Fa Fu*, *Bu Shi Zheng Zong*, *Zeng Shan Bu Yi*, *Huang Jin Ce*, *Mei Hua Yi Shu*, *Qin Ding Xie Ji Bian Fang Shu*, *Yu Ding Xing Li Kao Yuan*, *Yu Xia Ji*.

---

### A.1 The calendar foundation: the ground everything stands on

The calendar is not one function but the shared premise of all 22. If it is wrong, every chart above it is wrong.

#### A.1.1 Basis

| Content | Source |
|---|---|
| Astronomical series and constants | Outside corpus: Jean Meeus, *Astronomical Algorithms*, 2nd ed. (algorithmic ideas are not copyrightable; the implementation here is independent) |
| True new moon and true solar term method | Outside corpus: *Shi Xian Li* |
| Sexagenary day count | Julian Day mod 60 (continuous day count, no breakpoints) |

#### A.1.2 Algorithm

Five files, layer by layer, **using no almanac table at all**:

```
julian.js       Gregorian ↔ Julian Day (Fliegel–Van Flandern integer formula), day number, weekday
     ↓
astronomy.js    Apparent solar longitude (truncated VSOP87 series)
                True new moon instants (JDE chapter series)
                ΔT (Espenak–Meeus polynomials)
                Dynamical time ↔ Beijing time conversion
     ↓
solar-terms.js  Solves "apparent solar longitude = solar term degree" by "circle number + phase", to the second
     ↓
lunisolar.js    Month from the new-moon day
                "13 new moons between two winter solstices → the first month without a principal term is leap; 12 → no leap"
     ↓
sexagenary.js   Sexagenary (Julian Day mod 60)
                Month changes at solar terms, year at spring begins, hour stem by the five-rat escape
```

**Why recompute instead of looking up**: table-driven code is always wrong on boundary days, and boundary days are exactly where accuracy matters most — leap-month attribution and month change both land on those instants. Tables have a more fundamental problem too: they fail outright outside their coverage, and cannot answer "why is this the first day of a leap month".

**Four hard sexagenary rules** (hard-coded, not configurable):

| Item | Rule |
|---|---|
| Year boundary | The instant of spring begins (立春) |
| Month boundary | The solar term instant |
| Day boundary | Changed at the start of the zi hour (23:00) |
| Zodiac animal | Follows the year pillar's branch |
| Hour stem | Computed live by the five-rat escape: `hour stem = (day stem index×2 + hour branch index) % 10` |

#### A.1.3 What it produces

| Capability | Precision / coverage |
|---|---|
| Gregorian ↔ Julian Day | Integer arithmetic, no accumulated error |
| Solar term instants | To the second; 3,576 terms from 1901–2049 compared: mean deviation 0 s, median 0 s, p99 = 1 s, maximum 60 s, all dates identical |
| Lunar month and day, leap months | All 73,049 days from 1901–2100, zero difference against the reference implementation |
| Sexagenary four pillars | Year, month, day, hour, with boundary handling for day and year changes |
| Zodiac, weekday, festivals, statutory holidays | Zodiac follows the year pillar; festivals per outside-corpus seasonal records and current statutory lists |

#### A.1.4 One deliberately preserved boundary convention

**When the solar term instant equals the birth instant, it is treated as "not yet crossed".**

Reason: the reference implementation rounds the term instant to the minute in its display layer, and the second-level residual is generally positive, so "born exactly at that minute" is in fact still before the term. This project pads the seconds field before comparing strings, avoiding the false ordering of `'22:00:0' < '22:00:00'`.

**Late zi hour and the year boundary**: the year and month pillars judge spring begins and the term crossing from the *original birth instant* (for example, at 23:00 on 1901-2-3 the day pillar has already advanced to 2-4, but spring begins has not arrived, so the year pillar is still the previous year's geng-zi); the day pillar still changes at 23:00; the hour stem is computed by the five-rat escape from the post-change day stem.

#### A.1.5 Tier

**A (astronomical part)**. Astronomical series are pure mathematics and independently verifiable; all 3,576 solar terms match.

---

### A.2 Calendar and almanac

#### A.2.1 Daily almanac

**Basis**

| Content | Source |
|---|---|
| Principles, day deities, yellow-black path | *Qin Ding Xie Ji Bian Fang Shu*, chapters 4–9 (principles), chapter 7 (yellow and black paths) quoting outside-corpus *Shen Shu Jing* |
| 28 mansions paired with days | *Qin Ding Xie Ji Bian Fang Shu*, chapter 1, quoting outside-corpus *Su Yao Jing* |
| Twelve day officers (建除) | *Qin Ding Xie Ji Bian Fang Shu*, "Twelve Day Officers" |
| Wealth and fortune deity directions | *Yu Xia Ji*, "Song of the Wealth Deity's Direction", "Song of the Fortune Deity's Direction" |
| 28-mansion auspiciousness | *Yu Xia Ji*, "Song of the 28 Mansions' Daily Fortune" |
| Joy deity moods | *Yu Xia Ji*, "Song of the Joy Deity's Moods" |
| Daily auspicious hours | *Yu Xia Ji*, "Song of Auspicious Hours by Day" |
| Three eight-mansion songs | *Yu Xia Ji*, "Song of the Nine Stars' Yearly Portents", "Song of Offspring", "Song of Chamber Fortunes" |
| Four废 (four废 days) | *Xie Ji*, "Four废" |
| Yang Gong taboo, visit-sick taboo, great bright days | *Yu Xia Ji* |
| Nobles (official-school) | *Qin Ding Xie Ji Bian Fang Shu*, prefatory chapter quoting *Li Hai Ji*; the *Siku* abstract of *Liu Ren Da Quan* corrects the popular mnemonic accordingly |

**Algorithm**

The twelve day officers are determined by the **difference between the day branch and the month-establishment branch**, not by day number:

```
index = (day branch − month branch) mod 12
sequence = 建 除 满 平 定 执 破 危 成 收 开 闭
```

Per the original wording "start 建 from the month establishment…… if the first month establishes yin, then the yin day starts 建 and proceeds through the twelve branches". The original implementation wrongly derived the branch by "day number mod 12" and has been corrected.

Yellow and black path deities: blue dragon, bright hall, golden casket, heavenly virtue, jade hall and life mandate are the yellow path; the other six are the black path. All 144 cells are recomputed against the original — "blue dragon starts at zi in the first month, golden casket at chen, life mandate at xu (forward through the six yang branches); bright hall starts at chou in the first month, heavenly virtue at si, jade hall at wei (forward through the six yin branches)" — with zero mismatches and a guarding assertion.

**Recomputed auspicious and baleful deities**: **43 deities** are derived item by item from the "day deities taking fixed stems and branches" section of *Xie Ji Bian Fang Shu*, chapter 9, including heavenly grace, crowing, crowing response, five harmony, removal deity, release deity, eight专, water-touching dragon, doubled day and others. **Six deliberately not derived**: precious day, righteous day, controlling day, dedicated day, punitive day and no-salary — the compendium does fix their stems and branches, but the two almanac columns "auspicious deities to approach" and "baleful deities to avoid" never list them (zero occurrences across all 336 days of 2024), so deriving them would only lower the match rate and mislead readers.

**What it produces**

Measured on 2024-02-10, 30 fields:

| Group | Fields |
|---|---|
| Time | `solar`, `weekday`, `isWeekend`, `lunar`, `ganzhi` |
| Deities | `值星` (value star), `天神` (day deity), `天神类` (class), `天神吉凶` (fortune), `天神断语` (reading), `天神别名` (alias) |
| 28 mansions | `二十八宿` |
| Directions | `方位` (joy, wealth, fortune, yang noble, yin noble deities) |
| Taboos | `彭祖百忌`, `胎神` (foetal deity), `冲煞` (clash), `特别忌` |
| Activities | `宜` (suitable), `忌` (unsuitable), `吉神宜趋`, `凶煞宜忌`, `历例吉神`, `历例凶煞` |
| Festivals | `节日`, `法定假期`, `特别吉` |
| Hours | `吉时`, `吉时说明` |
| Reference | `通例参考`, `按神推` |

**School disagreements and self-limits**

| Disagreement | How this project handles it |
|---|---|
| Whether the joy deity is a day or hour matter | *Xie Ji*, chapter 9 ("Correcting Errors") argues it belongs to the hour school and that a daily table is wrong in every case; this layer keeps a day-stem table because the almanac needs one row, and states the disagreement |
| Whether the 28 mansions can be derived | *Xie Ji* explicitly denies it ("to fit an uneven heaven to fixed mansions is in no way a workable principle"); this layer uses a modern almanac anchor (Thursday = horn mansion) and **does not claim textual proof** |
| Noble deity derivation | The old table was the popular mnemonic and had two wrong entries for the geng stem; replaced with the official-school stem-combination derivation |
| Daily activities | The popular *Yu Xia Ji* edition has only categorised auspicious days and monthly taboos, no full "sixty sexagenary days × daily activities" table; the 3,600 cells are internally consistent, but all 300 month-breach cells still list activities as suitable, quantified in the output |
| Foetal deity | The popular edition has only "the deity's location by day", no sixty-day foetal table; marked unverified |

**Tier**: **A (principles / deities / mansion five-element and bird-image / separation and extinction monthly taboos / wealth and fortune deities / mansion auspiciousness / joy deity moods / daily auspicious hours) · C (daily activities / foetal deity)**.

#### A.2.2 Lunar conversion

**Basis**: outside-corpus *Shi Xian Li* for true new moons and true solar terms; solar terms via VSOP87.

**Algorithm**: see 4.1; this is essentially the calendar foundation's public interface.

**What it produces**: lunar month and day, leap-month marker, solar term, zodiac animal, lunar year structure (month lengths, whether a leap month exists).

**Tier**: **A**.

---

### A.3 Four Pillars (four functions)

Four Pillars takes the four sexagenary pairs of the birth instant as input and reasons about five-element relations. All four functions share one chart output and each adds a layer on top.

#### A.3.1 Four Pillars chart

**Basis**

| Content | Source |
|---|---|
| Pillar derivation | *Yuan Hai Zi Ping*, *San Ming Tong Hui*, "On Year, Month, Day and Hour" |
| Hidden stems (human element duties) | *San Ming Tong Hui*, "On the Human Element's Duties" |
| Three strength factors | *Di Tian Sui*, "Decline and Flourishing"; *San Ming Tong Hui*, "On the Five Elements' Flourishing, Strong, Resting and Confined States" |
| Na Yin | *San Ming Tong Hui*, "On the Images of Na Yin" |
| Foetal origin | *Yuan Hai Zi Ping*, "Chapter on Preferences and Taboos" ("where the five elements end is the foetal origin") |
| Life palace | *San Ming Tong Hui*, "On Sitting in the Life Palace" |
| Five-rat escape | *San Ming Tong Hui*, "On Escaping Months and Hours" |

**Algorithm**

The four pillars come from the calendar foundation's sexagenary functions; hidden stems follow the day-count allocation in "On the Human Element's Duties". **The snake branch's hidden stems are taken as 丙 → 戊 → 庚**, per the original "戊 seven days, 庚 five days, 丙 eighteen days" — the original implementation had 丙 → 庚 → 戊 and has been corrected.

Na Yin takes "gold in sand" rather than "sand and stone gold", per the Na Yin text.

**What it produces**

Measured for 1990-06-15 at 10:00, 14 top-level fields:

| Field | Content |
|---|---|
| `input` / `solar` / `lunar` | Input echo, Gregorian, lunar |
| `shengxiao` | Zodiac animal |
| `pillars` | Four pillars, each with `干`/`支`/`干支`/`干五行`/`支五行`/`阴阳`/`十神`/`藏干`/`藏干十神`/`纳音`/`旬空`/`星运`/`自坐` |
| `日主` | Day master |
| `藏干` | Hidden stems across the chart |
| `纳音` | Na Yin for four pillars |
| `旬空` | Void for four pillars |
| `胎元` | Foetal origin |
| `命宫` | Life palace |
| `五行` | Five-element distribution (totalling 100%) |
| `月令司令` | The governing element of the month command |
| `换日口径` | The day-change rule used |

**Tier**: **A**. Noted: the three strength factors are qualitative in the original and are not converted to scores.

#### A.3.2 Pattern analysis

**Basis**

| Content | Source |
|---|---|
| Useful god selection | *Zi Ping Zhen Quan*, "On the Useful God" |
| Forward and reverse application | *Zi Ping Zhen Quan*, "On the Useful God" (auspicious deities applied forward, inauspicious applied in reverse) |
| Climate adjustment | *Qiong Tong Bao Jian* |
| Solitary image, forward/reverse, decline and flourishing | *Di Tian Sui*, "Images (Solitary Image)", "Forward and Reverse", "Decline and Flourishing" |

**Algorithm**

Three schools' selections are presented side by side in the order "forward/reverse → climate adjustment → support and restrain". **This order is this repository's choice, not a rule in the texts**, and is stated as such.

Two judgements changed per the texts:

| Item | Old convention | Corrected | Basis |
|---|---|---|---|
| Body strength | 50/30/20 self-assigned weights | Three factors: season, place, force | *Di Tian Sui*, "Decline and Flourishing" |
| Support/restrain direction | Strong body takes "what I control (wealth)" | Strong body takes "what controls me (officers and ghosts)"; weak body takes "what generates me (resource)" | *Zi Ping Zhen Quan*, "the strong are restrained" |

Climate-adjustment useful gods were revised item by item against *Qiong Tong Bao Jian* — 13 entries.

**What it produces**: month command, month-command ten god, exposed stems, pattern name, three schools' selections, strength score with item-by-item basis.

**Tier**: **A**. Noted: three schools side by side; the order is this repository's choice.

#### A.3.3 Symbolic stars

**Basis**: *San Ming Tong Hui*, "On the Tian Yi Noble", "On the Yang Blade", "On the Tai Ji Noble", "On the Golden Chariot", "On the Hall of Learning", "On the Yuan Chen", and "On Year, Month, Day and Hour" (where Wen Chang, the solitary phoenix, four废 days and heaven's amnesty appear).

**Algorithm**

Each derived per the original wording; six differ from common tables:

| Star | Common claim | This project (per the text) |
|---|---|---|
| Tian Yi noble | Geng merged into Xin (wu/yin) | Jia, Wu and Geng all take chou/wei ("jia wu geng ox and sheep") |
| Wen Chang | Jia-si, Yi-wu, Bing-shen… | Jia-si, Yi-hai, Bing-xu, Ding-chen, Wu-shen, Ji-wu, Geng-yin, Xin-wei, Ren-mao, Gui-chou |
| Yang blade | All ten stems have a blade | Only the five yang stems (jia-mao, bing-wu, wu-wu, geng-you, ren-zi); yin stems have none |
| Solitary phoenix | 5 days | 8 days (yi-si, ding-si, xin-hai, wu-shen, jia-yin, bing-wu, wu-wu, ren-zi, per the old song) |
| Four废 | Winter: bing-wu, ding-si | Winter: bing-wu, ding-wei ("the three calendars' concord adds… ding-wei") |
| Heavenly joy | Two schools | Both noted, not merged |

**What it produces**: Tian Yi noble, Wen Chang, peach blossom (Xian Chi), post horse, canopy, general star, yang blade, lu spirit, void, solitary stars, red luan and heavenly joy, heavenly and monthly virtue, Tai Ji noble, golden chariot, hall of learning, Yuan Chen and others, **each with its derivation stated**.

**Tier**: **A**. Noted: the derivations for golden spirit, child star and hook-and-tangle are incomplete and unimplemented. Items absent from the texts (Tai Ji noble, golden chariot, red beauty) are marked "unverified".

#### A.3.4 Luck cycles

**Basis**: *San Ming Tong Hui*, "On Major Cycles", "On Minor Cycles", "On Tai Sui"; *Yuan Hai Zi Ping*, "On Major Cycles".

**Algorithm**

| Item | Rule |
|---|---|
| Direction | Yang male and yin female forward; yin male and yang female reverse |
| Starting age | Three days per year |
| Major cycles | Eight steps |
| Minor cycles | **Two methods side by side** (year-based and hour-based), neither chosen over the other |
| Annual cycles | Ten-year groups with Tai Sui relation judgements |

Tai Sui relations cover five classes: year harming the day stem, day offending the year lord, true Tai Sui, punitive Tai Sui, and the coincidence of annual cycle and luck cycle.

**What it produces**: direction, starting age, eight major cycles (stems/branches + start and end years + ages), two minor-cycle methods, ten-year annual cycles with Tai Sui relations.

**Tier**: **A**. Noted: the two minor-cycle methods are kept side by side; the direction of an annual-luck clash is undefined and both readings are preserved.

---

### A.4 Zi Wei Dou Shu (two functions)

#### A.4.1 Zi Wei chart

**Basis**

| Content | Source | Tier |
|---|---|---|
| Palace readings (168 entries) | *Zi Wei Dou Shu Quan Shu*, "Questions and Answers on the Stars" | **A (direct textual proof)** |
| Star placement mnemonics | Absent from the base text in the repository (`grep` for "starting Zi Wei", "five-element bureau", "star placement", "major limit" returns zero hits) | **C (Zhongzhou school convention)** |
| Four transformations table | The base text mentions 化祿/化權/化科/化忌 only in 4 reading sentences, with no consolidated table | **C (conventional table)** |

**Algorithm**

| Item | Rule |
|---|---|
| Life palace | From yin, count forward through birth month, then backward through birth hour |
| Body palace | From yin, count forward through birth month, then forward through birth hour |
| Five-element bureau | Determined by the Na Yin of the life palace's stem and branch (water 2 / wood 3 / metal 4 / earth 5 / fire 6) |
| Zi Wei star | By five-element bureau + birth day |
| Fourteen major stars | Zi Wei series (Zi Wei / Tian Ji, then reverse with a gap, Yang, Wu, Tong, Lian) + Tian Fu series placed forward |
| Auxiliary stars | Zuo Fu and You Bi (birth month), Wen Chang and Wen Qu (birth hour), Tian Kui and Tian Yue (year stem), Lu Cun with Qing Yang and Tuo Luo (year stem), Huo Xing and Ling Xing (year branch + birth hour), Di Kong and Di Jie (birth hour) |
| Major limits | From the bureau number; yang male and yin female forward, yin male and yang female reverse |

**Reading retrieval**: `data/palace-readings.js` transcribes 12 palaces × 14 stars = 168 entries verbatim, including Ming-dynasty usages such as "servants" and "punishment and restraint", unrewritten.

Three retrieval rules:

1. **Two stars in one palace are listed side by side**, never merged;
2. **An empty palace does not borrow the opposite palace** — the electronic base text has zero hits for "borrowing stars", so there is no textual basis; the palace is left blank rather than following the conventional borrowing inference;
3. Output order: life palace → body palace → remaining palaces, one line per major star as "palace · star: original text", each palace emitted once.

**What it produces**

Measured, 15 top-level fields: `input`, `lunar`, `阴阳`, `流曜`, `五行局`, `命宫`, `身宫`, `命主星`, `身主星`, `四化`, `cells` (twelve-palace layout), `命宫判`, `大限`, `口径`.

**School disagreements and self-limits**

| Disagreement | Handling |
|---|---|
| Four transformations for wu and ren stems | Both schools stated in the documentation |
| Leap-month attribution | The fifteenth counts in the current month |
| Brightness (temple/fallen) table | Absent from the base text, not implemented |
| Three-directions-four-corners confluence | The base text gives single-star single-palace readings with no confluence entries, not implemented |
| Geng-stem transformations | Disagreement noted |

**Tier**: **A (the 168 readings) / C (star placement and four transformations)**. **This is the most honest labelling in the project**: the readings are the original text, but the star-placement mnemonics genuinely are not in the base text — what is missing is a book, not code.

#### A.4.2 Four transformations

**Basis**: *Zi Wei Dou Shu Quan Shu* (transformations scattered under individual star entries, no consolidated table; the Zhongzhou conventional table is used).

**Algorithm**: ten-stem transformation table, selected by year stem.

| Year stem | Transformations |
|---|---|
| Jia | Lian, Po, Wu, Yang |
| Yi | Ji, Liang, Zi, Yin |
| Bing | Tong, Ji, Chang, Lian |
| Ding | Yin, Tong, Ji, Ju |
| Wu | Tan, Yin, Yang, Ji |
| Ji | Wu, Tan, Liang, Qu |
| Geng | Yang, Wu, Yin, Tong (**disputed**) |
| Xin | Ju, Yang, Qu, Chang |
| Ren | Liang, Zuo, Zi, Wu (**disputed**) |
| Gui | Po, Ju, Yin, Tan |

**What it produces**: birth-year transformations, transformed star palace placement, full ten-stem table.

**Tier**: **C**. The per-stem table is conventional, not direct textual proof.

---

### A.5 Qi Men Dun Jia (seven functions)

Qi Men is the most complex of the 22, split by "branch" into seven functions, one file each.

#### A.5.1 Hour chart (rotating plate, chai-bu)

**Basis**: *Qi Men Dun Jia Tong Zong*, "Method for Determining the Three Origins"; *Qi Men Bao Jian*, "Explaining the Talisman Head", "Explaining the Value Talisman and Value Envoy", "Explaining the Jade Girl Guarding the Gate", "Explaining Compulsion", "Explaining the Three Wonders Obtaining the Envoy", "Explaining the Three Wonders Roaming the Six Instruments".

**Algorithm**

| Step | Rule |
|---|---|
| Ju determination | Yang dun: winter solstice 174, minor cold 285, major cold 396, spring begins 852, rain water 963, awakening of insects 174, spring equinox 396, clear and bright 417, grain rain 528, summer begins 417, grain full 528, grain in ear 639; Yin dun: summer solstice 936, minor heat 825, major heat 714, autumn begins 258, end of heat 147, white dew 936, autumn equinox 714, cold dew 693, frost descent 582, winter begins 693, minor snow 582, major snow 471 (each triplet = upper, middle, lower origin ju numbers) |
| Chai-bu origin | The nearest jia/ji day before the target is the talisman head; talisman head branches zi/wu/mao/you = upper origin, yin/shen/si/hai = middle, chen/xu/chou/wei = lower |
| Instrument placement | Order wu, ji, geng, xin, ren, gui, ding, bing, yi; yang forward and yin reverse from the ju-number palace; each of the nine palaces places instruments independently (the central five hosting kun-2 is used only for palace value) |
| Six jia xun heads | Jia-zi wu / jia-xu ji / jia-shen geng / jia-wu xin / jia-chen ren / jia-yin gui |
| Star home palaces | Peng 1, Rui 2, Chong 3, Fu 4, Qin 5, Xin 6, Zhu 7, Ren 8, Ying 9 |
| Gate home palaces | Rest 1, Death 2, Harm 3, Block 4, Open 6, Fear 7, Life 8, Scenery 9 |
| Eight spirits | Value talisman, flying serpent, great yin, six harmony, white tiger, black warrior, nine earth, nine heaven; from the value talisman palace, yang forward and yin reverse |
| Rotating ring order | Clockwise [kan 1, gen 8, zhen 3, xun 4, li 9, kun 2, dui 7, qian 6] |
| Value talisman | Follows the hour stem |
| Value envoy | Follows the hour branch palace |

**The central five hosts kun-2, per the "old edition"**: *Qi Men Bao Jian*, "Explaining the Nine Palaces", reads "one edition has yang charts hosting the central five in two, yin charts in eight…… but the old edition mostly follows the former, so it is followed here". This project therefore does not distinguish yang from yin and always hosts the central five in kun-2 (`HOME5 = 2`). Choosing the other edition would shift every yin-dun chart wholesale (value talisman palace, heaven-plate stars, value envoy palace, flying plate), and the two readings cannot be mixed.

**What it produces**

Measured, 19 top-level fields: `input`, `干支`, `四柱`, `节气`, `遁`, `局`, `旬首`, `值符`, `值符宫`, `值使`, `值使落宫`, `地盘`, `日家属性`, `cells` (nine-palace layout), `八神所司`, `九星气应`, `八门旺衰`, `口径`, `类象`.

**Tier**: **A**. The value envoy palace was recomputed against two worked examples in the *Tong Zong* — 4 double-hours, 20 items, all correct.

#### A.5.2 Day chart

**Basis**: *Qi Men Dun Jia Tong Zong*, "Appendix: Worked Examples of Day Qi Men".

**Algorithm**: one ju per 60 days, three origins per 180 days: yang 1/7/4, yin 9/3/6; counted from the nearest jia-zi day before the relevant solstice or equinox. The value talisman follows the day stem (jia uses the xun-head instrument); the value envoy steps through palaces by "the day stem's position in its xun − 1" (nine-palace numeric order including the central five, yang forward and yin reverse, hosting kun-2 when landing on the centre). Eight gates spread along the rest-life-harm-block-scenery-death-fear-open ring; heaven-plate stars along peng-ren-chong-fu-ying-rui-zhu-xin, with Tian Qin following Tian Rui; the spirit plate follows the great value talisman, yang forward and yin reverse.

**What it produces**: ju number, value talisman and envoy, nine-palace layout, day-chart attributes.

**Tier**: **A**.

#### A.5.3 Quarter chart

**Basis**: *Qi Men Bao Jian*, "Explaining the Value Talisman and Value Envoy" (palace-counting method). **There is no dedicated quarter-chart chapter in the repository.**

**Algorithm**: 50 quarters per double-hour, quarter stems and branches, quarter index, day-chart layout.

**Verification path** (recorded 2026-10-31): the full text of *Dun Jia Yan Yi* was searched; "quarter chart / quarter ju / one hundred quarters" returned zero hits — no dedicated chapter exists, so tier C is maintained.

**What it produces**: quarter ju, quarter stems and branches, quarter index, corresponding day-chart layout.

**Tier**: **C**. The quarter-ju recursion and the gates following the quarter stem's yin/yang are single-source; marked unverified, switchable back with `八门恒顺`.

#### A.5.4 Bao Jian day chart

**Basis**: the original text of *Qi Men Dun Jia Tong Zong*, "Appendix: Worked Examples of Day Qi Men".

**Algorithm** (implemented literally, without re-splitting yin and yang dun)

> "After the winter solstice use yang dun, after the summer solstice use yin dun. Zi and wu days use ju two, and so on. Chou and wei days use ju six, yin and shen days use ju one, mao and you days use ju eight, chen and xu days use ju four, si and hai days use ju nine. The method for raising the nine stars and eight gates need not again distinguish yin from yang dun. On every jia-zi day Tian Peng rises from gen-8 palace, Rui is at li-9, flying forward through the nine palaces. On yi-chou day Tian Peng rises from li-9, Tian Rui at kan-1. Each day the eight gates shift forward by one; thus on jia-zi day the rest gate rises from kan-1. Every three days they turn forward one palace, not entering the central five."

Implementation: ju number = the day-branch table (no dun distinction); the nine stars start on jia-zi day with Tian Peng at gen-8 and shift forward one palace daily along Luoshu order (including the central five); the eight gates start on jia-zi day with the rest gate at kan-1, turning forward one palace every three days without entering the central five.

Recomputation check: jia-zi day Tian Peng 8 / Tian Rui 9, yi-chou day Tian Peng 9 / Tian Rui 1; jia-zi to bing-yin rest gate at kan-1, ding-mao to ji-si at kun-2, geng-wu to ren-shen at zhen-3, gui-you to yi-hai at xun-4, bing-zi to ding-yin at qian-6 — matching the original item by item.

**What it produces**: ju number, eight-palace gate-star layout, day-chart comparison.

**Only the three things the original gives**: ju determination, nine stars, eight gates. The eight spirits, the heaven-plate three wonders and six instruments, and the value talisman and envoy (this form has no xun-head concept) are not given by the original and are therefore not output — **nothing is invented**. The original's own note expresses doubt ("the gates crossing one palace in three days… is all inexplicable; preserved as is"), and this module transcribes without judging.

**Tier**: **A**.

#### A.5.5 Year and month charts

**Basis**: *Qi Men Dun Jia Tong Zong*, "Appendix: Worked Examples of Year Qi Men" and "Appendix: Worked Examples of Month Qi Men".

**Algorithm**: year ju number and yin-yang dun; month ju by 8-ju recursion from the first lunar month.

**What it produces**: year ju, yin-yang dun, month ju, nine-palace layout.

**Tier**: **A**. Two schools on the "repeated" (伏吟) case are kept side by side.

#### A.5.6 Flying plate

**Basis**: *Qi Men Bao Jian* (the flying plate has no dedicated chapter in the original); the four-pillar ju determination follows *Tong Zong*, "Method for Determining the Three Origins".

**Algorithm**: flying-plate nine-palace movement, central palace not hosted, Tian Qin listed separately.

**Verification path** (2026-10-31): the full text of *Dun Jia Yan Yi* was searched; "flying plate / nine-palace flying" returned zero hits ("flying palace pattern" refers to a different configuration — the value talisman adding geng — not the flying-plate layout) — tier C maintained.

**What it produces**: flying-plate nine-palace layout, central palace handling, Tian Qin position.

**Tier**: **C**.

#### A.5.7 Qi Men pattern detection

**Basis**: *Tong Zong*, "General Rhapsody on Qi Men Secrets" for the nine stars' base grades; *Bao Jian*, "Explaining Qi Response" for "the month I generate is flourishing"; 81 ten-stem interaction patterns, the eight gates' and nine stars' domains, the three wonders' joys and angers; **three deceptions and five falsities defined item by item in *Dun Jia Yan Yi***.

**Algorithm**

Eight pattern classes, each corrected against the original:

| Pattern | Original rule | Old implementation's error |
|---|---|---|
| Three wonders entering the tomb | "The yi wonder at palace two, the bing and ding wonders at palace six. Palace two hides wei, palace six hides xu. Yi wood is buried at wei, bing and ding fire at xu" | Yi written as palaces 6/2, ding as palace 8 → corrected to yi[2], bing[6], ding[6] |
| Three wonders under restriction | "The yi wonder at palaces six and seven, wood restricted by metal; the bing and ding wonders at palace one, fire restricted by water" | Mixed in a stem-restriction reading ("meeting geng/xin or ren/gui") → narrowed to the palace reading |
| Gate compulsion | "The open gate at palaces three and four, rest gate at palace nine, life gate at palace one, scenery gate at palace seven…… the harm and block gates at palaces two and eight, death gate at palace one, fear gate at palaces three and four" | Only five gates → all eight added, with separate wording for auspicious and inauspicious gates |
| Three wonders obtaining the envoy | "It means obtaining the three auspicious gates, the value envoy adding a wonder…… and further obtaining an auspicious gate as value envoy" | Wrongly labelled "yi adding ji/xin, bing adding wu/geng, ding adding ren/gui" → correctly renamed **three wonders roaming the six instruments** |
| Three wonders roaming the six instruments | "Yi roams ji and xin, bing roams wu and geng, ding roams ren and gui" | Confused with obtaining the envoy → now separated |
| Six instruments striking punishment | "The jia-zi wu instrument at palace three, jia-xu ji at palace two…" | Consistent with the original, unchanged |
| Jade girl guarding the gate | "The earth-plate six ding guarding the value envoy's gate" | Consistent |
| Five inauspicious hours | "The hour stem overcoming the day stem" | Consistent |

**Three deceptions and five falsities were upgraded to tier A** (2026-10-31, after *Dun Jia Yan Yi* was added): the old version followed a conventional mnemonic, and its conditions for "human falsity" and "spirit falsity" disagreed with the original; corrected.

**What it produces**: ten-stem interaction patterns such as Azure Dragon Turning Its Head and Flying Bird Diving into the Nest, five inauspicious hours, three wonders entering the tomb, three wonders under restriction, gate compulsion, three wonders obtaining the envoy, three wonders roaming the six instruments, six instruments striking punishment, jade girl guarding the gate, three deceptions and five falsities, and the nine escapes.

**Tier**: **A**. **The nine escapes remain conventional**, pending a text (candidates: *Qi Men Wu Zong Gui*, or an annotated *Yan Bo Diao Sou Ge*).

---

### A.6 Liu Yao (two functions)

#### A.6.1 Hexagram casting

**Basis**

| Content | Source |
|---|---|
| Stem assignment | *Bu Shi Zheng Zong*, "Song of Stem Assignment when Installing the Hexagram" |
| Generation and response | *Bu Shi Zheng Zong*, "Verses on Installing Generation and Response" |
| Noble deities | *Bu Shi Zheng Zong*, "Song of Noble Deities" |
| Interval lines | *Bu Shi Zheng Zong*, "Song on Determining Interval Lines" |
| Useful god, hidden and flying, month breach, two appearances, generation-flourishing-tomb-extinction, hidden movement | *Zeng Shan Bu Yi*, "Chapter on the Useful God", "Chapter on Flying and Hidden Gods", "Chapter on Month Breach", "Chapter on Two Appearances", "Chapter on Generation, Flourishing, Tomb and Extinction", "Chapter on Hidden Movement" |
| Category readings | *Huang Jin Ce*, "General Judgement" and 26 category chapters |
| Broken gold rhapsody | *Bu Shi Zheng Zong*, "Broken Gold Rhapsody" |

**Algorithm**

Eight-palace hexagram order: qian/gou/dun/pi/guan/bo/jin/da-you; kan/jie/tun/ji-ji/ge/feng/ming-yi/shi; gen/bi/da-chu/sun/kui/lv/zhong-fu/jian; zhen/yu/jie/heng/sheng/jing/da-guo/sui; xun/xiao-chu/jia-ren/yi/wu-wang/shi-ke/yi/gu; li/lv/ding/wei-ji/meng/huan/song/tong-ren; kun/fu/lin/tai/da-zhuang/guai/xu/bi; dui/kun/cui/xian/jian/qian/xiao-guo/gui-mei.

Stem assignment per the original song: qian metal jia-zi outer ren-wu; kan water wu-yin outer wu-shen; gen earth bing-chen outer bing-xu; zhen wood geng-zi outer geng-wu; xun wood xin-chou outer xin-wei; li fire ji-mao outer ji-you; kun earth yi-wei outer gui-chou; dui metal ding-hai outer ding-si. For yin hexagrams (xun, li, kun, dui) the song's character order runs from the sixth line down, so reading it backwards yields lines one to six.

**The kun hexagram's outer three lines were wrongly written as ren-zi, ren-yin, ren-chen**, corrected per the original "kun takes yi and gui" to gui-chou, gui-hai, gui-you.

Generation and response: home palace 6/3, first generation 1/4, second 2/5, third 3/6, fourth 4/1, fifth 5/2, wandering soul 4/1, returning soul 3/6.

Six relatives by the palace's five element: what generates me = parents; what I generate = offspring; what controls me = officers and ghosts; what I control = wife and wealth; same as me = siblings.

Six spirits: jia/yi blue dragon, bing/ding vermilion bird, wu hook-and-tangle, ji flying serpent, geng/xin white tiger, ren/gui black warrior, arranged forward from the first line.

**What it produces**

Measured, 31 top-level fields: `input`, `本卦`, `变卦`, `动爻`, `宫`, `世`, `应`, `上下卦`, `本卦纳甲`, `变卦纳甲`, `变卦宫`, `爻线`, `伏飞神`, `卦身`, `卦体` (six-clash / six-harmony / wandering soul / returning soul), `卦宫类象`, `年命卦宫`, `动静`, `断语`, `用神`, `禄马贵人`, `取用`, `星煞`, `间爻`, `类象`, `日干`, `月建`, `日辰`, `旬空`, `缺料`.

**Five judgements changed per the texts**

| Item | Old convention | Corrected | Basis |
|---|---|---|---|
| Useful god absent | Search the hidden god directly | First take the day and month as the useful god; only when they are not the useful god search the palace's first hexagram | *Zeng Shan Bu Yi*, "Chapter on Flying and Hidden Gods" |
| Useful god selection | Illness and travel mapped to officers and ghosts; self mapped to siblings | Self-occupying categories (self, illness, travel) take the **generation line** as the useful god | *Zeng Shan Bu Yi*, "Chapter on Travel", "Self-Occupation of Illness" |
| Hexagram change generation | Unimplemented | Three categories: transforming to generate, to control, to be harmonious (comparing eight-palace five elements, not upper and lower trigrams); for transforming to control the original is quoted: "regardless of the useful god's decline or flourishing, judge as inauspicious" | *Zeng Shan Bu Yi*, "Chapter 24 on Hexagram Change Generation, Control, Tomb and Extinction" |
| Ghost entering the tomb | Unimplemented | Only judges officers and ghosts entering the day tomb, movement tomb or transformation tomb, and must judge by strength | *Zeng Shan Bu Yi*, "Chapter 30 on Ghosts Entering the Tomb" |
| Three punishments | Conventional groups | Six paired punishments plus four self-punishments, adding "mao punishing wu" and "wei and chen punishing each other"; the original does not list "shen punishing yin" or "chou punishing wei", so they are not added | *Zeng Shan Bu Yi*, "Chapter 21 on Three Punishments" |

**Of the four subjects for ghosts entering the tomb, "body generation" is not used** — *Bu Shi Zheng Zong* has a dedicated chapter refuting it.

**Tier**: **A**.

#### A.6.2 Strength analysis

**Basis**: as above, plus *Huang Jin Ce*'s 26 category chapters, and *Zeng Shan Bu Yi*, "Chapter 26 on Generation, Flourishing, Tomb and Extinction", "Chapter 23 on Movement and Scattering", "Chapter 22 on Hidden Movement", "Chapter 31 on Solitary Movement".

**Algorithm**

Month and day establishment relations → six qualitative bands (flourishing, strong, balanced, resting, confined, and the transitional case). **All 18 numeric "score" fields were deleted** (+2/−2/±1.2/±0.6 were self-assigned; *Zeng Shan Bu Yi* only makes qualitative day-and-month judgements).

Timing was rewritten per *Zeng Shan Bu Yi*, "General Notes on Timing by Category".

**What it produces**: month and day establishment relations, the six states, month breach, void, hidden movement markers, timing.

**Tier**: **A**. Noted: multiple generation and control relations for the useful god are only classified and counted, never weighted.

---

### A.7 Mei Hua Yi Shu

**Basis**: *Mei Hua Yi Shu*, "Worked Examples for Year, Month, Day and Hour", "General Formula for Body and Use", "Divination Methods"; *Zhou Yi* (hexagram and line texts).

**Algorithm**

Casting per the original:

> "The year, month and day are the upper hexagram. The year, month and day plus the hour total is the lower hexagram. The year, month, day and hour total takes the moving line. Thus zi year is one, chou year two, up to hai year twelve. Months count the first month as one up to the twelfth, also twelve. Days count the first day as one up to the thirtieth, thirty."

**The old implementation used the Gregorian month and day, which has been corrected to the lunar calendar** (first month = 1, first day = 1). Example: 2024-02-10 at 12:00 = jia-chen year, first month, first day, wu hour → 5+1+1 = 7 (gen), 7+7 = 14 (kan) → Mountain over Water, Moving Hexagram; moving line 14 % 6 = 2.

The nuclear hexagram, changed hexagram, body and use (the hexagram containing the moving line is use, the other is body) and the remainder conventions (remainder 0 on division by eight is kun, on division by six is line six) all agree with the original and are unchanged.

**What it produces**

Measured, 15 top-level fields: `input`, `起卦`, `上卦`, `下卦`, `本卦`, `互卦`, `变卦`, `动爻`, `体用`, `体气`, `互变合参`, `类象生克`, `断语`, `口径`.

Also the *Zhou Yi* judgement, image text and moving-line text (posterior casting uses both line text and judgement).

**Tier**: **A**. Noted: the prior-heaven path (casting by year, month, day and hour) takes body-use generation and control as the main judgement, with hexagram and line texts as reference only; **the sixty-four hexagram readings are summaries of hexagram meaning, not original text**.

---

### A.8 Feng Shui (two functions)

#### A.8.1 Life gua (eight mansions)

**Basis**: *Qin Ding Xie Ji Bian Fang Shu*, chapter 2, "Great Wandering Year Hexagram Changes" (hexagram-flipping method); *Yu Xia Ji*, "Song of the Great Wandering Year" and "Nine Stars' Yin-Yang and Fortune" (placement order and grades); *Qin Ding Xie Ji Bian Fang Shu*, chapter 34, "Men's and Women's Nine Palaces" quoting outside-corpus *San Yuan Jing*.

**Algorithm**

Life gua: add the last two digits of the birth year to a single digit → subtract from 11 for males, add 4 for females; a result of 5 becomes gen-8 for males and kun-2 for females; 10 becomes 9 (li) for males and 1 (kan) for females.

The eight wandering-year stars follow the hexagram-flipping method: starting from the home palace's three lines, flipping each position in the sequence "top, middle, bottom, middle, top, middle, bottom, middle" yields in order:

```
Life (greedy wolf, wood) → Five Ghosts (chaste, fire) → Longevity (martial, metal) → Six Killings (literary, water)
→ Mishap (emolument, earth) → Heavenly Doctor (giant gate, earth) → Severed Life (broken army, metal) → Fixed Position (assistant, wood)
```

Original: "Qian's top line changes to dui as greedy wolf, dui's middle line changes to zhen as five ghosts, zhen's bottom line changes to kun as martial, kun's middle line changes to kan as literary, kan's top line changes to xun as emolument, xun's middle line changes to gen as giant gate, gen's bottom line changes to li as broken army, li's middle line changing back is qian as assistant".

**Each of the eight stars occupies exactly one palace, never two in one** — the old table had a case of two stars sharing a palace, corrected.

**Upgraded to tier A on 2026-10-31 after *Yu Xia Ji* was added**: the song's eight lines placed gate by gate match the table generated by the flipping method in **all 56 cells** (the two methods corroborate each other); the nine stars' yin-yang and grades follow the original (life is most auspicious, heavenly doctor next, longevity next, severed life most inauspicious, five ghosts most inauspicious, six killings next inauspicious, mishap next inauspicious).

**What it produces**

Measured, 7 fields: `出生年`, `性别`, `命卦`, `命卦数`, `东西四命`, `八方` (eight wandering stars and eight-direction fortune), `三元命卦`, `口径`.

Three songs from *Yu Xia Ji* are also integrated — timing (nine stars' yearly portents), offspring, and chamber fortunes — **without converting to scores**.

**Disagreements**: fixed position (assistant) is given in the original as "left assistant next inauspicious, right undetermined", while convention has it as mildly auspicious; **both readings are preserved**. The three-yuan nine-palace method is presented alongside the great wandering year method.

**Tier**: **A**.

#### A.8.2 Flying stars (Xuan Kong)

**Basis**: annual purple-white from *Qin Ding Xie Ji Bian Fang Shu*, chapter 14, "Three Yuan Purple White"; monthly from *Yu Ding Xing Li Kao Yuan*, "Three Yuan Monthly Nine Stars"; daily and hourly from *Yu Xia Ji*, "Song of Three Yuan Daily White" and "Song of Three Yuan Hourly White".

**Algorithm**

| Layer | Rule |
|---|---|
| Annual | Centre = ((9 − ((Gregorian year − 2000) mod 9)) mod 9) + 1 (2024 = 3 green, 2025 = 2 black) |
| Monthly | By **solar-term month** (first month = yin month from spring begins); zi/wu/mao/you years start the first month at 8 white, yin/shen/si/hai years at 2 black, chen/xu/chou/wei years at 5 yellow, stepping **backward** monthly into the centre, then flying forward |
| Daily | Boundaries at the start of each 30° solar-longitude segment (winter solstice / rain water / grain rain / summer solstice / end of heat / frost descent); the first jia-zi day on or after the segment start is the starting-star day, with starting stars 1 white (forward) / 7 red (forward) / 4 green (forward) / 9 purple (reverse) / 3 green (reverse) / 6 white (reverse); centre = starting star ± elapsed days (mod 9) |
| Hourly | Day branches zi/wu/mao/you start at 1 (after winter solstice) or 9 (after summer solstice), chen/xu/chou/wei at 4 or 6, yin/shen/si/hai at 7 or 3; forward after the winter solstice, reverse after the summer solstice |
| Three-yuan nine periods | From 1864, one period per 20 years (upper yuan period 1 1864–1883 …… lower yuan period 9 2024–2043) |

Nine-palace output order is fixed as "xun 4, li 9, kun 2 / zhen 3, centre 5, dui 7 / gen 8, kan 1, qian 6", matching almanac illustrations.

**All four layers upgraded to tier A on 2026-10-31 after *Yu Xia Ji* was added**: annual purple-white matched across 177 star positions with zero difference; the monthly centre table matches item by item; daily and hourly purple-white were upgraded after the addition, and during verification **a swapped starting star for the "four seasons / four beginnings" in the hourly layer was found** (formerly 4·7, now 7·4 per the original) and corrected.

**What it produces**: three-yuan nine periods, annual, monthly, daily and hourly purple-white (each with nine-palace layout and centre star).

**Tier**: **A (all four layers)**. Only "three-yuan nine periods starting 1864" remains a conventional division.

---

### A.9 Da Liu Ren (two functions)

#### A.9.1 Liu Ren chart

**Basis**: *Liu Ren Da Quan*, chapter 1, "Worked Examples"; chapter 3, "Songs and Rhapsodies (Contemplating the Moon Sutra)"; chapters 7–10, "Collected Lessons".

**Algorithm**

| Step | Rule |
|---|---|
| Monthly general | Changes at principal terms: rain water hai deng-ming / spring equinox xu he-kui / grain rain you cong-kui / grain full shen chuan-song / summer solstice wei xiao-ji / major heat wu sheng-guang / end of heat si tai-yi / autumn equinox chen tian-gang / frost descent mao tai-chong / minor snow yin gong-cao / winter solstice chou da-ji / major cold zi shen-hou |
| Heaven and earth plates | Heaven[x] = (x + M − T) mod 12 (M = monthly general branch index, T = divination hour branch index) |
| Day stem lodging | Jia-yin, yi-chen, bing-si, wu-si, ding-wei, ji-wei, geng-shen, xin-xu, ren-hai, gui-chou |
| Four lessons | Lodging → stem-above → above-above / day branch → branch-above → above-above |

The nine gates follow the original in this order: thief-and-overcoming → comparison/knowing-one → wading-harm → distant-overcoming → Pleiades → separate-responsibility → eight专 → repeated-chant → reverse-chant.

| Gate | Rule |
|---|---|
| Thief and overcoming | One above overcoming below = chief head; one below stealing from above = repeated trial; the overcome branch becomes the first transmission |
| Comparison / knowing one | Yang days take yang branches, yin days take yin branches; when all or none compare, enter wading-harm |
| Wading harm | Count depth of being overcome, take the deeper; when equal, the meng above-star is "seeing the mechanism", the zhong above-star "examining the subtle", and if still equal, "embellishing flaw" |
| Distant overcoming | Spirit distantly overcoming the day = mugwort arrow, **taken first**; day distantly overcoming the spirit = catapult, **taken after**; multiple lessons compared as in the comparison gate |
| Pleiades | Yang days take the spirit above you, yin days the spirit below you, as the first transmission; hard days take chen then day, soft days day then chen, as middle and last |
| Separate responsibility | Incomplete four lessons: hard days take the spirit above the stem's combined lodging, soft days the branch's forward triple harmony; middle and last both from the stem-above |
| Eight专 | Two lessons with stem and branch in the same position: yang days count three forward from the stem-above, yin days three backward from the branch's yin; middle and last from the stem-above; no distant overcoming |
| Repeated chant | With overcoming take it; without, hard days the stem-above and soft days the chen-above, with successive three punishments as middle and last; if the first transmission self-punishes, the middle reverses day and chen; if the middle self-punishes again, the last takes the clash |
| Reverse chant | With overcoming still use thief-and-overcoming / comparison / wading-harm, first and last identical while clashing the middle, not called "without reliance"; without overcoming the six days ding-chou, ji-chou, xin-chou, ding-wei, ji-wei, xin-wei are named well-rail / without reliance / without kin, taking the day branch's post horse as first, branch-above as middle, stem-above as last |

**Two places where the early implementation disagreed with the texts and were corrected**: (1) distant overcoming labelled "spirit overcoming the day" as catapult and "day overcoming the spirit" as mugwort arrow, with the priority reversed; (2) reverse chant with overcoming was wrongly called "without reliance", whereas "without reliance" refers specifically to the six days without overcoming.

The noble mnemonic uses the **official-school stem-combination derivation**: yang nobles counted forward from zi (jia-wei, yi-shen, bing-you, ding-hai, wu-chou, ji-zi, geng-chou, xin-yin, ren-mao, gui-si); yin nobles counted backward from shen (jia-chou, yi-zi, bing-hai, ding-you, wu-wei, ji-shen, geng-wei, xin-wu, ren-si, gui-mao). Per *Qin Ding Xie Ji Bian Fang Shu*, prefatory chapter quoting *Li Hai Ji*; the *Siku* abstract of *Liu Ren Da Quan* also corrects the popular "day chou night wei" mnemonic accordingly. Day = mao through shen; night = you through yin.

Heavenly general order: noble, flying serpent, vermilion bird, six harmony, hook-and-tangle, blue dragon, sky, white tiger, great constant, black warrior, great yin, queen of heaven; nobles placed forward when at hai/zi/chou/yin/mao/chen and backward at si/wu/wei/shen/you/xu.

**What it produces**

Measured, 33 top-level fields: `input`, `干支`, `月将`, `天地盘`, `四课`, `三传`, `发用`, `课体`, `昼夜`, `贵人`, `十二天将`, `旬首`, `旬空`, `驿马`, `月驿马`, `天马`, `三传遁干`, `连茹`, `日干支序`, `孤虚`, `本命`, `行年`, `命上`, `年上`, `应期`, `口径`, `杂课`, `将性`, `将态`, `将象`, `年命判`.

**Tier**: **A**. Noted: heavenly and monthly virtue are not implemented because the Liu Ren plate has no four-meng positions (the virtue-celebration lesson takes only the two stem-branch virtues).

#### A.9.2 Bi Fa analysis

**Basis**: *Liu Ren Da Quan*, chapter 11, "Bi Fa Fu (upper)", items 1–70; chapter 12, "Bi Fa Fu (lower)", items 71–100; chapter 1, "Explanation of the Twelve Generals".

**Algorithm**

**95 of the 100 items** are machine-decidable. Three judgements were corrected against worked examples in the original:

| Item | Original worked example | Old implementation's error |
|---|---|---|
| 17/18/73 "all void" | "Ren-zi day, stem-above zi, three transmissions yin, mao, chen, all void" — a xun has only two void branches, so three transmissions all falling in the same xun's void is structurally impossible; "all void" therefore means **the first and middle transmissions fall in this xun's void** | Judged as "all three void", which scanned zero occurrences across the whole period |
| 49 Two nobles overcome | Returned branch indices; the old implementation compared the number directly against heaven-plate character strings, never matching → converted to characters first | Never matched |
| 73 Front and back pressing | What retreats is **the day branch's earth-plate position** (ren-yin day, branch yin retreats one to chou; chou earth overcomes ren water as a stem ghost), not "the three transmissions retreat one" | Wrong criterion |

**Six items remain undecided**: 34 (later supplied), 93, 97, 98, 99 and 100 — their commentary is methodology for reading a lesson, with no independent plate criterion.

**Item 56, "heaven's net wrapping oneself in self-invited wrong"** requires the querent's own life branch to share a branch with the stem-above tomb spirit; a Liu Ren divination hour is not a birth time, so the life branch must be given explicitly in the query. When a life branch is supplied, it is hittable 174 times across the full period, showing the criterion itself is sound.

**What it produces**: structured three transmissions and four lessons, Bi Fa item detection (95 items), and the textual basis for each.

**Tier**: **A**.

---

### A.10 Regression baseline for the 22 functions

Correctness follows the **public-domain texts in the repository**, never an existing implementation. "Zero difference" below means **equivalent under the same convention** (proving the rebuild introduced no regression), not that the reference implementation is authoritative.

| Item | Cases | Difference |
|---|---|---|
| Four Pillars, ten gods, hidden stems, Na Yin, void, patterns, symbolic stars, strength | 876,588 | **0** |
| Luck cycles (stems/branches, starting age, landing years) | 1,753,176 | **0** |
| Zi Wei (life palace, body palace, life/body rulers, bureau, twelve-palace stars and transformations) | 1,779,456 | **0** |
| Almanac and lunar conversion | 73,049 days | **0** |
| Eight-mansion life gua | 596 | **0** |
| Flying stars, four layers | Full range | **0** |
| Qi Men family (hour / day / quarter / year-month / flying / Bao Jian / patterns) | 876,588 | **1** substantive difference (see below) |

**That one difference**: 1996-07-07 at 03:00. The reference table rounded the true value 03:59:4x up to 04:00:00, while this implementation stops at 03:59:00, so the term determination differs by an hour → ju, value talisman and value envoy each differ by one item. **This table is more precise, not wrong.**

**About 5.36 million cases in total.**

### A.11 Four self-checks that pin the conclusions down

| Check | What it governs | Current state |
|---|---|---|
| `check:cites` | Every chapter title must be findable in the base text (prevents invented citations) | 277 citations, 0 problems |
| `audit-invariants` | Structural invariants (no duplicate star/gate/spirit, value talisman in the value talisman palace, five-element percentages summing to 100…) | 1,680 sample sets, 0 failures |
| `check:readings` | Every clause of a reading must come verbatim from the base text (prevents polish posing as original) | 493 entries / 791 clauses, 0 untraceable |
| `check:refs` | The 20 base texts themselves are not truncated and their header metadata is intact | All 20 pass |

These four are not decoration: `check:cites` once found 87 problems among 178 citations (wrong chapter, wrong volume, wrong book attributed), all resolved item by item.

### A.12 To move from tier C to A, what is missing is a book, not code

| Pending item | Current tier | Text needed |
|---|---|---|
| Zi Wei star placement, four transformations, major limits | C | Another edition of *Zi Wei Dou Shu Quan Shu* containing "star placement mnemonics", "transformation table" and "starting major limits" (the current base text is 715 lines holding only the 168 readings) |
| Qi Men quarter chart and flying plate | C | No dedicated chapter exists in the repository; a comparable Ming-Qing edition with a complete worked quarter-plate example is required |
| Almanac foetal deity table | C | An almanac's daily foetal table (the popular *Yu Xia Ji* has only "the deity's location by day") |
| Almanac daily activities | C | A complete *Ao Tou Tong Shu* or *Xiang Ji Tong Shu* (the current *Yu Xia Ji* has only categorised auspicious days and monthly taboos) |
| Eight-mansion star grades | Upgraded to A | Resolved by *Yu Xia Ji* |
| Qi Men three deceptions and five falsities | Upgraded to A | Resolved by *Dun Jia Yan Yi* |
| Daily and hourly purple-white | Upgraded to A | Resolved by *Yu Xia Ji* |

**The integration path is fixed**: place the new text in `refs-texts/` with the five metadata fields → `check-refs` passes → write citations as "book · chapter" → `check-cites` passes → wire the reading table into `check-readings` → `npm test` and `npm run check` all green before the upgrade counts.

**Upgrading a tier is not editing a comment; it is replacing evidence.**

---

## Related Files

- Changelog: [`CHANGELOG.md`](./CHANGELOG.md)
- Evidence map (each claim → source text → verifying script): [`docs/EVIDENCE-MAP.md`](./docs/EVIDENCE-MAP.md)
- Caliber notes (grading rules for statistics and claims): [`docs/CALIBER-NOTES.md`](./docs/CALIBER-NOTES.md)
- Public comparison report: [`docs/COMPARISON-REPORT.md`](./docs/COMPARISON-REPORT.md)
- Site design and deployment: [`docs/SITE-DESIGN.md`](./docs/SITE-DESIGN.md) · [`docs/DEPLOY.md`](./docs/DEPLOY.md)
- Licence layering and routing: [`LICENSING.md`](./LICENSING.md) · Third-party components: [`NOTICE`](./NOTICE)
- Chinese version: [`README.md`](./README.md)
