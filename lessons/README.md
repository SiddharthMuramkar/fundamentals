# Lesson Plans

One YAML file per Lesson (`session-NN.yaml`): the fixed, ordered Step sequence for that Lesson. Hand-authored, owner-reviewed. Ingestion **validates** these files against `SLIDES.md`; it never generates or rewrites them.

Decided in [Lesson Step plans for all 12 Lessons](https://github.com/SiddharthMuramkar/fundamentals/issues/2).

## Schema

```yaml
lesson: 7                # = Session number
title: "Valuing a Contractual Claim (Bonds)"
steps:
  - id: s07-ytm          # stable slug; progress is keyed on this, never on position
    title: "Yield to maturity"
    type: interactive    # hook | concept | interactive | example | quiz | recap
    slides: ["7.4"]      # Slide refs, ALWAYS quoted strings ("7.10" must not become 7.1)
    objective: "..."     # one line: what the learner can do afterwards
    seed: >-             # 1–3 sentences steering the tutor's angle/analogy; not the content itself
      ...
    widget: bond-pricer  # optional; provisional name, finalised by "Widget catalog across all 12 Lessons"
```

## Rules (enforced at ingestion)

1. First Step is `hook`, last Step is `recap`; at least one `quiz`; no two `quiz` Steps adjacent.
2. 6–12 Steps per Lesson.
3. Every Slide in the Session is referenced by at least one `concept` / `interactive` / `example` Step. Exempt: `N.0` title Slides and image-only Slides (5.12). A Slide may appear in several Steps.
4. `quiz` and `recap` Steps reference only Slides already covered by an earlier Step.
5. Every Slide ref must exist in `SLIDES.md`; ids unique across all Lessons.
6. `widget`: required on `interactive`, absent on `hook`, optional elsewhere.
7. Any violation fails ingestion hard: no auto-repair. Editing `SLIDES.md` means editing these files by hand.
