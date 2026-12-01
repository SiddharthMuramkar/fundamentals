# Foundations of Finance Tutor

An AI-guided learning platform that teaches Aswath Damodaran's 12-session *Foundations of Finance* course in plain language.

## Curriculum

**Session**:
One of the 12 units of source content in `SLIDES.md`, numbered 1–12.
_Avoid_: Module, chapter

**Slide**:
A numbered `N.M` section of a Session in `SLIDES.md` (e.g. Slide 7.5); the smallest citable unit of course content.
_Avoid_: Section, page

**Lesson**:
The learning unit a learner works through in the app; exactly one per Session.
_Avoid_: Course, class, session (when meaning the app unit)

**Step**:
One ordered, typed stage of a Lesson (hook, concept, interactive, example, quiz, recap) that the learner advances through deterministically.
_Avoid_: Beat, stage, phase

**Lesson Plan**:
The fixed, ordered sequence of Steps for one Lesson, each tied to the Slides it teaches; authored ahead of time and reviewed by the owner, never improvised by the tutor.
_Avoid_: Curriculum, syllabus, script

## Tutoring

**Detour**:
A free-form learner question asked mid-Lesson that is answered without changing the learner's current Step.
_Avoid_: Tangent, side question

**Turn**:
One tutor response to one trigger (a learner message, a Widget Action, or the opening of a fresh Lesson); it may span a Step change.
_Avoid_: Reply, exchange, round

**Widget**:
An interactive generative-UI component (calculator, chart, quiz, balance sheet) the tutor places in front of the learner.
_Avoid_: Card, gadget, control

**Stage**:
The right half of the Lesson screen, holding at most one live Widget at a time; only the tutor puts a Widget on it, changes it, or clears it.
_Avoid_: Canvas, panel, board

**Widget Snapshot**:
The learner's current Widget inputs plus what they changed since the tutor's last turn, sent with the learner's next turn; never contains computed results.
_Avoid_: Widget state (ambiguous), context

**Widget Action**:
A deliberate learner gesture on a Widget (submit a quiz, Explain this, choose an option, Continue) that starts a tutor turn on its own; there are four of these, and adding one is a spec change.
_Avoid_: Event, click, interaction

**Preset**:
A named, fixed set of Widget inputs that reproduces a worked example from a Slide (e.g. the BBB bond of Slide 7.10), along with the outputs the Slide states.
_Avoid_: Example, template, default

**Dataset**:
A named table of figures taken from a Slide (or transcribed from a Slide's chart), which chart Widgets display; the tutor refers to it by name and never supplies the figures itself.
_Avoid_: Data, series, feed

**Citation**:
A reference from tutor output to a specific Slide, shown so the learner can open the underlying source.
_Avoid_: Source, footnote

## People

**Owner**:
The single person who runs the app: supplies the keys, approves Lesson Plans, and is the only one who can open `/admin`. The Owner is also a Learner.
_Avoid_: Admin (as a role name), operator, teacher

**Learner**:
A signed-in person working through Lessons; their progress, Turns and usage are recorded against them.
_Avoid_: Student, user (when meaning the person learning)

**Guest**:
A signed-out visitor using the scripted Lesson 7 preview; nothing is saved and no Turn is billed.
_Avoid_: Anonymous user, visitor

## Usage

**Daily Cap**:
The most a Learner's Turns may cost in one calendar day. Once it is reached, the tutor stops taking that Learner's Turns until the next day. The Owner can set it per Learner, and the Owner is exempt from it.
_Avoid_: Quota, budget, allowance

**Global Cap**:
The most all Learners' Turns together may cost in one calendar month. Once it is reached, the tutor is paused for everyone except the Owner until the month resets.
_Avoid_: Spend limit, budget

## Quality

**Eval Scenario**:
One staged moment in a Lesson (a Step, what came before, and the learner's message or Widget Action) used to judge how well the tutor handles it.
_Avoid_: Test case, fixture, prompt
