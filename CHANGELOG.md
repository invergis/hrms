# Changelog

Every release of the Invergis Enterprise theme, newest first. Version
numbers are the ones in `style.css`; WordPress refuses an uploaded zip
whose version is not newer than the installed one.

### 1.8.9

**Fixes the fatal error in 1.8.8. Upgrade straight past it.**

1.8.8 declared `invergis_capability_icon()` in `inc/template-tags.php`. The
theme already had a function of that name in `inc/capabilities.php`, so PHP hit
a redeclaration at load and took the whole site down with "There has been a
critical error on this website". `php -l` does not catch this — each file is
valid on its own; only loading them together fails.

The duplicate is gone, and the AI section now calls the resolver the theme
already had, which is the better one: it takes an **assigned** icon per service
and capability, falls back to **whole-word** keyword matching, and falls back
again to the parent service's own icon. Whole-word matching is the point — the
version 1.8.8 added matched substrings, so "Storage" would have been read as a
retrieval capability.

The six marks the design draws are now assignments in that map, under
`artificial-intelligence`: knight, sparkle, stack, chip, speech bubble, bolt.
The service page's capability cards read the same map, so a capability shows
the same icon on the home page and on its own page.

Nothing else about the section changed — the layout, illustration, dividers and
contrast are as 1.8.8 describes them, and the 252 render checks still pass.

Two checks were added so this class of error cannot ship again:

* **A duplicate-declaration scan** over every function the theme declares. Run
  against the 1.8.8 tree it names the clash and both files; against this one it
  reports 215 functions and no duplicates.
* **A boot harness** that loads `functions.php` under a WordPress stand-in and
  renders every home template part, which is what surfaced the fatal in the
  first place.

### 1.8.8

**The AI & Generative AI section, redrawn to the design.**

Three zones across the row — copy, illustration, capability grid — in place of
the copy-and-checklist pair it was. The words did not change: the eyebrow,
heading, lead and button label were already what the design asks for, and the
grid is the first six capabilities on the *Artificial Intelligence* service
record, so editing that record edits this section.

* **A new illustration**, `assets/images/ai-hub.svg`: an isometric AI processor
  linked out to cloud, servers, data, analytics, code and automation. Drawn for
  this theme — 11 KB of vector, no stock art, no font dependency (the chip's
  "AI" is stroked, not typeset). It is a Customizer setting (**AI section
  illustration**), so it can be replaced or cleared.
* **Icons matched to what each label says**, not stored beside it. Capabilities
  are free text on the service record, so `invergis_capability_icon()` reads the
  label: *AI Strategy & Consulting* takes a knight, *Generative AI* a sparkle,
  *Large Language Models* the stack, *Machine Learning* the chip, *Natural
  Language Processing* a speech bubble, *AI Automation* a bolt — the six the
  design draws. Rename one and it keeps a sensible mark. Four new glyphs ship
  with it (`knight`, `sparkle`, `message`, `bolt`), all selectable elsewhere.
* **The heading's accent word** now uses the pipe the Why Us heading already
  uses: `Build What's Next With|AI`. An editor moves the break; the theme does
  not guess at a word count. A site still holding the un-piped default is
  migrated on upgrade.
* **Dividers that do not depend on the column count.** The grid runs 2, 3, 2
  and 1 across as the page narrows. The per-breakpoint `nth-child` rules that
  used to draw its hairlines lost to each other on specificity — the narrow
  ones never applied, so cells doubled the panel's border at phone widths. Each
  cell now casts its own top and left hairline outward, where the panel's
  `overflow: hidden` clips the outermost ones. One rule, every breakpoint.

Measured at nine widths from 1600 down to 360 (252 checks): no label exceeds
two lines, nothing overflows, the artwork never reaches either neighbour, and
every divider is present without doubling. Contrast on the band — heading
16.50:1, lead 8.61:1, eyebrow 6.01:1, the accent word 5.56:1, tile labels
8.29:1, tile icons 4.02:1. The button's fill was set from the brand colour at
62%, where white on it read **4.42:1**; it is 74% now and reads 4.95:1, with
the hover at 4.60:1.

### 1.8.7

**One dark ground for the whole site: `#071F3D`.**

The dark surfaces were two colours, not one. The hero, the capability band,
the code blocks and the footer took `#1c242c` — a near-neutral charcoal — while
the service and industry card bands took `#0B1F35`, a true navy. Stacked down a
page the two read as a mismatch rather than a system, which is what the
screenshots showed. Every dark surface is now the one navy.

* `--iv-navy` is `#071F3D`, and `--iv-navy-deep` is gone: the service and
  industry bands point at `--iv-navy` like everything else, so there is a
  single token to change.
* `--iv-navy-raised` (`#0E2B4E`) and `--iv-navy-line` (`#1B3E6A`) are tints of
  it rather than of the old charcoal. The raised tone is what separates two
  dark sections stacked in a row; against the band it now steps **1.16:1**
  where the old pair stepped 1.03:1, so stacked layers actually read as layers.
* The hero and page-hero gradients took their base stop as a literal
  `#1c242c`, which meant the Customizer's dark colour never reached them. They
  now start from `var(--iv-navy)`, so changing the dark colour moves the heroes
  with the rest of the site.
* A site already holding `#1c242c` (or the older `#071A2B`) as its stored
  **Customizer** dark colour is migrated to `#071F3D` on upgrade. A colour the
  client picked themselves is left alone.

Measured at 1440 on the real stylesheets: every text colour on the new ground
passes AA with room — white headings 16.50:1, body `#A8BED2` 8.61:1, the
`#6FB3E2` eyebrow 7.25:1, footer body `#93A9BF` 6.81:1, footer links 10.88:1,
code blocks 12.51:1. The light service card reads 15.38:1 against the band.

Deliberately unchanged: the light palette. Page `#F7FAFF`, alternate `#EDF5FD`,
white header and cards, `#102A43` headings and `#526579` body are the values
supplied for the light side of the site and have not moved. This release
changes what was already dark, not the pages that were light.

### 1.8.6

Body copy is led at **1.75**, as the reference page sets its running text
(16px over 28px). The base `line-height` was 1.65, so every paragraph without
a line-height of its own — section introductions included — now reads at the
reference's rhythm. Poppins is wider than the face that 1.65 was tuned for,
which is the other reason for the extra leading.

Deliberately unchanged: short blocks (card copy, labels, meta) keep their
tighter values, and large leads keep theirs, because leading should fall as
type grows. Long-form article and case-study content was already 1.75.

The theme sets body copy at 17px, so 1.75 lands at 30px rather than the
reference's 28px; the ratio is what carries, not the absolute.

### 1.8.5

Poppins throughout, matching the reference page.

The page we were matching turned out to be set in `Poppins, arial, sans-serif`
with body copy at 16px/400 — one family for headings and text alike, not a
pairing. So the body face moves from Inter to Poppins and the request gains the
**400 weight** body copy is set in; without it the browser would synthesise a
regular from the 500 and the page would sit subtly heavy.

That makes it one family in one request. Inter stays in the fallback stack
behind Poppins, and as a Customizer choice, but is no longer downloaded — one
fewer font file than the two-family version.

Both faces remain selectable under **Brand & Typography**; picking two
different ones still fetches both in a single request.

### 1.8.4

The ninth service is **IT Consulting & Strategy** again. It was renamed to
carry "& Staff Augmentation" from an earlier reference; the later one keeps the
theme's own title, and the brief says keep the existing titles. All nine now
match that reference exactly, in order.

A note on how the cards look: they take each service's **featured image** where
one is set and the theme's bundled drawing otherwise. The bundled drawings are
dark navy, so without featured images each card reads as a dark block above a
light strip. With light illustrations — which is what the reference uses — the
card is one continuous light panel. The layout is the same either way; only the
picture changes.

### 1.8.3

The service cards are redesigned: the illustration on top, the name underneath
on the card's own ground.

The name used to sit on the picture behind a scrim. On illustrations with light
areas that was hard to read whatever the scrim did, and it is the thing this
release fixes. Picture and words now have separate areas — the illustration at
its own 8:5 ratio so nothing is cropped, about two thirds of the card at
desktop width, and the name beneath it in `#102A43` on `#F0F8FF`, measured at
**13.65:1** against the pixels actually painted behind it. "Learn more" clears
AA at 5.69:1, and the round button sits beside them, centred on both lines.

Cards are 16px-cornered with a subtle border and shadow, 24px apart, in a
1200px measure with 80–100px of section padding, three to a row on desktop,
two on tablet, one on mobile, every card the same height. Hover lifts the card
5px, scales the illustration to 1.03, darkens the button and casts a soft blue
shadow, all over 250ms; `prefers-reduced-motion` drops all of it. Keyboard
focus draws a ring around the whole card.

Two faults found by measuring rather than looking:

- `grid-row: 1 / -1` on the button resolved `-1` against an *explicit* grid
  that was never declared, so it spanned one row and centred on the title
  instead of on both lines. The rows are declared now.
- The generic tile hover scales to 1.06 and sits later in this stylesheet at
  identical specificity, so it beat the 1.03 rule — including inside the
  reduced-motion block, where the illustration kept scaling. Naming both
  classes settles it.

The nine services, their titles, links, illustrations and the dark navy band
are unchanged; the band is now the palette's `#0B1F35`.

### 1.8.2

Headings are set in **Poppins**, body copy stays **Inter**.

Typography is two tokens now: `--iv-font-heading` and `--iv-font`. Every
heading level takes the heading face, as does the large figure in the stat
band — a `<dt>`, so it is named explicitly rather than inherited. Body copy,
leads, buttons and everything else stay on the body face.

Both faces come in **one** Google Fonts request. Picking the same face for
both collapses it to one family, and the system stack for both removes the
request entirely. The heading stack falls through to the body face, so a
heading never flashes a serif while the webfont is in flight.

The display headings carried tracking tuned for Inter, as tight as `-0.04em`.
Poppins sets wider at the same size, so eleven display rules were relaxed
proportionally rather than left to close up.

Both faces are Customizer controls under **Brand & Typography** —
*Heading typeface* and *Body typeface*, each offering Inter, Poppins, Manrope,
Plus Jakarta Sans or the system stack.

### 1.8.1

The palette is applied as design tokens, so it reaches everything at once:

| Role | Value | Token |
| --- | --- | --- |
| Main background | `#F7FAFF` | `--iv-page` *(new)* |
| Alternate section | `#EDF5FD` | `--iv-mist` |
| Header and cards | `#FFFFFF` | `--iv-white` |
| Primary brand | `#0E65A7` | `--iv-primary` *(unchanged)* |
| Secondary brand | `#4FA3E0` | `--iv-secondary` *(new)* |
| Headings | `#102A43` | `--iv-ink` |
| Body text | `#526579` | `--iv-muted` |
| Borders | `#DFE9F3` | `--iv-border` |

White was the colour everything fell back to, because the page was white. The
page is `#F7FAFF` now, so white is the card and header colour and sections that
declared white explicitly take the page ground instead.

Measured against the three light grounds: headings 13.3–14.64:1, body text
5.46–6.01:1 (up from 5.08:1), primary 5.55–6.11:1, borders 1.12–1.23:1. **The
secondary brand measures 2.49–2.75:1 on light grounds**, so it carries no text
or meaningful mark there — it is used on dark sections and as a decorative
accent in the drawings, which is where it already was.

The same values now reach the block editor's colour palette and Elementor's
globals, so a page built in either starts from the site's colours rather than
last month's. The dark sections, the footer and the CTA band are not in the
palette and are unchanged.

### 1.8.0

Service cards are the picture: one image filling the card, the name over it on
a dark scrim, "Learn more" beneath, and a round blue button in the corner. Nine
cards, three to a row, every one the same size — the grid is an even three-up
instead of the old twelve-column arrangement that made the first row shallower
than the rest.

**IT Staff Augmentation is removed**, leaving nine services, and IT Consulting
is renamed *IT Consulting & Staff Augmentation*. Its capability detail and its
entry in the capability map go with it. The section copy that counted ten now
says nine.

**On an existing site the tenth post is not deleted.** The theme does not
remove content: if `/services/it-staff-augmentation/` exists it will keep
rendering, now without bundled copy. Trash it in **Services** in wp-admin.

The pictures are each service's own artwork, as before — the theme ships one
per service and a featured image on the post overrides it. The reference's
photographs are licensed stock and are not in the theme; set them as featured
images and they will fill these cards.

### 1.7.4

The industries panel is laid out as a grid, which fixes two things at once.

The heading now spans the full width instead of sharing a 520px column with
the list — squeezed into half of that, the heading line wrapped five times and
the paragraph under it ran four words wide. The list and the picture share the
row beneath it.

The picture is a grid cell rather than an element positioned over the section
and bled off the viewport edge. Bled, it was stretched to fill a half-screen
box at any height — a 800px drawing painted across 1000px and cropped. As a
cell it is bounded by the row: it ends level with the list, and it is never
enlarged past its own pixels. Stacked, it is capped at 800px and centred for
the same reason.

### 1.7.3

The industries panel shows the selected sector's image, and moving down the
list changes it.

Each sector resolves to its own picture: its featured image where one is set,
the bundled drawing for that sector otherwise, and the panel illustration only
if it has neither. Every image is in the page from the start, stacked and
crossfaded, so selecting is a repaint — nothing is fetched mid-interaction and
a slow connection cannot leave the panel blank.

The rows stay links. The first activation of a row selects it; a second follows
it. A pointer selects by hovering, so a click on the row it is already over
goes straight through; a touch, which cannot hover, gets one tap to look and
one to go. Keyboard focus selects, and Enter follows. With JavaScript off the
rows are plain links and the first sector's image stands.

The seam between the picture and the list is a gradient now rather than the
fade built into the one drawing, since a photograph would otherwise meet the
list on a hard vertical line.

### 1.7.2

The Public Sector and Logistics and Hospitality copy is rewritten so none of it
claims work that has not been done. The use cases sit under a heading reading
"Representative engagements", where a finished outcome — "Case management
moved off an unsupported platform" — reads as a past client engagement. They
are now the shape of the work instead: "Moving case management off an
unsupported platform without a service break". Taglines, excerpts, overviews
and solutions were rewritten in the same pass.

The other six industries are the client's own copy and are untouched. They are
still phrased as completed outcomes, so the eight read slightly differently
until those are reviewed too.

### 1.7.1

Public Sector and Logistics and Hospitality join the industries, bringing the
list to the eight the panel was designed around. Each is a full record like the
other six — tagline, overview, five challenges, four solutions, four use cases
— with its own icon and its own record artwork in the same dark house style.

**On an existing site they do not appear by themselves.** Industries come from
the `industry` post type once any posts exist, and the theme never creates
content behind you. Go to **Appearance → Theme Setup** and run the seeder: it
skips every slug that already has a post, so it adds these two and changes
nothing else.

The copy is seed copy, written to the sector rather than to your track record.
Read it before the pages go public, the use cases especially.

### 1.7.0

Industries is a sector list against an illustration, on the home page and the
industries archive, replacing the navy card grid on both.

The list is the navigation: one row per sector, icon, name and a mark at the
end, in a white panel on a pale blue ground, with the illustration filling the
right half and bleeding off the edge. A row lights up solid blue on hover and
on keyboard focus — nothing is marked as *selected*, because nothing here is
selected; every row is a way out. White on the lit row measures 6.11:1, and a
resting label 17.74:1.

Three settings under **Homepage Sections**: the display word, the heading line
beside it, and the illustration (a seventh drawing, `industries.svg`, which
fades out towards the left so it meets the list without a seam). Clear the
illustration and the list takes the full width.

Both pages render one template part, the archive passing `head => false`
because its hero already carries the title. The **About page renders the same
part**, so it changes with them. The strip on service pages is a different part
and keeps its navy treatment, as do the related-industry strips and the
Elementor industries widget.

### 1.6.16

The home page's approach timeline carries the illustration too, beside its
heading on the shared row. It reuses the drawing from 1.6.15 — it is the same
five phases either way — but reads its own setting, **Customize → Invergis
Theme → Homepage Sections → Approach illustration**, so an editor changes each
section's image where that section's settings are. Clearing one leaves the
other alone.

Six drawings across seven settings now, the two approach sections being the
one deliberate pair.

### 1.6.15

Our Approach carries an illustration, beside its heading on the shared row. A
sixth drawing, `assets/images/approach.svg`: one track, five gates, each
carrying the thing you leave the phase holding. The gate count and the baseline
dots are tied to the five phases that ship, and the test asserts they stay in
step.

Two sections are titled "Our Approach". This is the detailed five-phase one on
the Our Approach page (`template-parts/about/approach`), which the Elementor
widget of the same name also renders, so it gains the illustration too. The
compact timeline on the home page (`template-parts/home/approach`) is a
different section and is untouched.

### 1.6.14

Work Culture carries an illustration, beside its heading, on the same row Our
Core Values uses. A fifth drawing, `assets/images/culture.svg`: three small
teams, joined inside and only loosely between each other, which is what that
section says.

It appears only beside a stacked header. Where the section is rendered with its
"See open positions" link, the header switches to the split layout, spreads
across the full width and has no slack left to put a drawing in — so the figure
stays out rather than squeezing it. The Work Culture page asks for the stacked
one, which is the only place the section is used today.

The row itself is now one declaration shared by both sections rather than two
copies of it: the `values-head` class added in 1.6.13 is `head-row`. Nothing
else referenced it.

### 1.6.13

Our Core Values carries an illustration, beside the heading rather than above
the cards. That section header caps at 780px, so on a wide screen the slack to
its right was already there; putting the drawing above the six cards would have
pushed them down for nothing. Below 1024px the row stacks and it sits under the
heading instead. The cards keep their own grid — the drawing takes no cell, and
the numbering still runs 01–06.

A fourth drawing, `assets/images/values.svg`: six marks on one beam, three a
side, level on its fulcrum, with a plumb line above it. The shared
`invergis_section_header()` helper was not touched, so no other section's
header moved.

The About page now carries three of the four illustrations. They are separate
Customizer settings, so clearing any one of them leaves that section as it was.

### 1.6.12

Vision & Mission carries an illustration too, spanning under the two panels
rather than sitting inside either — they are a pair, and so is what it draws:
one arch, two piers, the keystone at the top.

That section is dark, so this is a third drawing made for navy:
`assets/images/purpose.svg`, light line work on a transparent background. It
sits straight on the section with no panel behind it. A raised-navy panel was
tried and measured at 1.03:1 against the section ground — invisible as a
surface, so it only boxed the drawing in; the line work itself reads between
2.7:1 and 15.7:1 there. The two light illustrations keep their hairline, which
is the opposite case: pale panels on white.

Replace it under **Customize → Invergis Theme → About Page**. A replacement
wants a transparent or dark image; a white one will sit on the navy as a bright
block.

### 1.6.11

The About page's story section carries an illustration, under the heading in
the label column — which held an eyebrow and a heading against three
paragraphs of narrative, so the slack was already there.

It is a second drawing, `assets/images/story.svg`, not the Why Us one: both
sections are on the About page and the same image twice would read as a
mistake. Three layers hanging off one spine, in the same house palette and on
the same light ground, with the same hairline edge. Replace it under
**Customize → Invergis Theme → About Page**, or clear the field and the column
is the heading alone.

### 1.6.10

Why Us and its illustration close the contact page, under the form rather than
above it — someone on that page is about to write to us, and nothing should
push the form down. There is no CTA band there because the form is the ask.

How the section grounds itself is now stated once rather than per page. It was
a list of selectors that grew by one each time the section landed somewhere
new; it is now mist by default, with white after a dark, mist, services or
industries band, where the break already exists. That reproduces the ground
every one of the eight pages already had, and any page it lands on next gets a
boundary without a rule being added. The `section--insight-list` and
`section--archive-list` classes added in 1.6.7 and 1.6.8 existed only for
those selectors and are gone again.

### 1.6.9

The Why Us section on the generic archive template is now gated to post type
archives, so `/case-studies/` and `/whitepapers/` keep it and the blog's
category, tag, date and author archives are plain again. The closing CTA is
ungated, so every archive still ends with the ask.

### 1.6.8

Why Us and its illustration on the case studies archive, between the card list
and the closing CTA, on the mist ground as on the insights archive.

Case studies have no `archive-case_study.php` of their own: `/case-studies/`
renders through the generic `archive.php`, which already draws them with their
own card. The service, industry, insight and job archives have their own
templates and are unaffected.

### 1.6.7

The insights archive carries Why Us and its illustration too, between the card
list and the closing CTA. The list above it is white, so this one takes the
mist ground rather than running into it — the card list gained a
`section--insight-list` class for the stylesheet to key off, and the sibling
rule the About page already used now covers both. The section sits outside the
`have_posts()` branch, so category term pages and an empty archive keep it.

### 1.6.6

The services and industries archives carry Why Us too, with its illustration.
On both it sits directly after the navy card band and before the closing CTA:
the closing argument where a visitor who has just read ten practices or six
sectors asks it, and the one place on either page where a white section follows
a navy one rather than another white one. Both use the client copy from the
Customizer, as the homepage and About page do.

### 1.6.5

The Why Us section on the careers page is addressed to candidates rather than
to buyers. It was the client argument — "Flexible Engagement Models", "shaped
to how you need to buy" — on a page a candidate is reading, which answered the
wrong question. It now has its own heading, paragraph and six reasons about
what the work is like to do.

The template part takes `eyebrow`, `heading`, `text` and `reasons` as
arguments, so a template addressing a different reader passes its own copy;
with none passed it still renders the client argument, as the homepage, the
About page and the Elementor widget do. The careers heading and paragraph are
editable under **Customize → Invergis Theme → Careers Page**; the six reasons
come from `invergis_default_candidate_reasons`, which is filterable. The
illustration stays a single shared setting — it is the same company either way.

### 1.6.4

Why Us now appears on the About page as well, with the same six reasons and
the same illustration — a visitor who came to About from the navigation never
passed the homepage, and this is the page where they ask the question. It sits
between Our Core Values and How We Work, on the mist ground so it does not run
into the white section above it. Both pages read the heading, paragraph and
illustration from the same Customizer fields, so there is one place to change
them.

### 1.6.3

The Why Us illustration is drawn on a light ground instead of navy: the same
composition — rising bars, a trend line with checkpoints, a hub and its nodes —
recoloured onto a pale blue-white gradient with the line work in the theme's
blue. It now reads as a panel on the page rather than a dark block beside light
copy. A hairline border in the theme's border colour defines its edge, which the
pale corner would otherwise lose against the white section.

### 1.6.2

The left column of Why Us ships with an illustration: `assets/images/why.svg`,
drawn for the theme in the same house style as the record artwork — the same
navy gradient, grid and light-blue line work. Replace it with your own under
Customize → Invergis Theme → Homepage Sections, or clear the field and the
column is copy alone.

### 1.6.1

Each of the six reasons carries its own colour — blue, green, purple, amber,
teal and rose — on the number badge and the mark beside it, as the reference
has. Each is stated once as the ink the number is set in, and both fills are
mixed down from it, so a card cannot end up with a number that fails against
its own tint. All six clear AA, from 4.61:1 to 6.07:1.

### 1.6.0

Why Organizations Choose Us is two columns: the argument on the left, the six
reasons in a three-across grid beside it. Each reason is numbered 01–06 with
its mark in the corner, so the block has an order to read rather than six
equal statements.

Three settings come with it, under Customize → Invergis Theme → Homepage
Sections: the paragraph (`why_text`), an optional illustration (`why_image`)
for the left column, and a pipe in the heading marking where the accent colour
starts — `Why Organizations|Choose Us`. No pipe, one colour. With no
illustration set the copy centres against the grid rather than leaving the
slack at the bottom.

### 1.5.4

The 404 page and both related strips carry the navy card band, so every place
a service or industry card appears now looks the same. On the 404 the cards
are a band of their own: the search form above them stays on white, where a
light-page control belongs.

Fixed while doing it: the "Industries we serve" strip on every service page
has been navy all along, but its header was never told — the heading was
rendering navy on navy at 1.05:1. It is inverted now, at 16.83:1.

### 1.5.3

The services archive carries the navy card band too, the same way the
industries one does. Both archives and the homepage now show the same card.
The 404 page and the related strips stay light: they are a few cards inside
an otherwise light page rather than a band of their own.

### 1.5.2

The industries archive carries the navy card band too. Its grid section takes
the same `section--industries` class the homepage block uses, so the cards get
the navy treatment from the one set of rules rather than a second copy. The
dark hero, the light overview above the band and the closing call to action
below it are unchanged.

### 1.5.1

The services and industries sections are a flat `#0B1E33` rather than the
gradient they carried. The gradient ran from `#1c242c` to `#0C3159`, and the
cards are `#13304F` — so it crossed the card's own value partway down the
section, and a card read as raised at the top and sunken at the bottom. The
grid lines and arcs over it still give the block its depth.

### 1.5.0

The service and industry cards on the homepage are navy. The label tints that
rotated through four pastels are gone, so every card in a grid is identical:
`#13304F` on a `#234B73` border at a 12px radius, the illustration held at
`brightness(0.92)`, a white 18px title and a `#4FA3E0` "Learn more" under it.
On hover the card lifts 4px, the border and the title go to `#4FA3E0` and the
image to full brightness, over 0.25s.

The navy is scoped to the two homepage sections. The same card renders on the
services and industries archives, the 404 page and the related strips, all of
which are light, and those keep a single neutral label — identical to each
other, as the pastels no longer rotate anywhere.

"Learn more" is an `aria-hidden` affordance rather than a second link: the
title's anchor already covers the whole tile, so a real anchor would be
unreachable beneath it and would read as a duplicate link.

### 1.4.1

Three sample case studies ship with the theme, **as drafts**. A case study
describes work done for a client, so publishing invented work would
misrepresent the company — these exist to show the page's structure and to be
rewritten. The client is described by type rather than named, and the body of
each carries a line saying what it is and to replace it before publishing.
Nothing appears on the site until someone publishes one.

They are created by the importer and by the upgrade, and a case study that
already exists is left exactly as it is, published or not.

### 1.4.0

Case studies have a page of their own. It was a hero and a block of prose; it
is now the structure a case study actually has — tags across the top, then THE
CHALLENGE, THE TRANSFORMATION and THE IMPACT, each a set of question-and-answer
pairs an editor fills in rather than prose they have to structure themselves,
with the engagement summary set as a pull quote in the margin beside the first
section. The section headings are large and light against bold questions; that
reversal carries the hierarchy, so there are no rules or boxes in the main
column and only the quote has a background.

Fill it in under **Case Studies → Add New → Case Study Details**: region and
industry become tags, and the three sections take one `Question | Answer` per
line. A section left empty is not rendered.

### 1.3.1

The insight article is redesigned. The header is two columns on desktop — the
billing, headline, standfirst and byline on the left, the article's image on
the right — so the page opens at the width of the site instead of as a narrow
column with empty space beside it. The body keeps a reading measure with the
article's own headings as a sticky contents list alongside, built from its h2s
and h3s and skipped when there are fewer than two. The byline credits the
company where the author's display name is still the login, so no article is
signed "admin", and the avatar is initials rather than a remote request.
Related insights are back, three to a row.

The contact form no longer asks which service or industry the enquiry is
about. Both are still read from `invergis_form_fields`, so a site that adds
them back through the filter gets them in the notification again, and an
inquiry stored before this keeps the values it was saved with.

### 1.3.0

The homepage can be edited in Elementor. It is the one page Elementor could
not simply take over — front-page.php draws it from the Customizer rather than
from page content, so "Edit with Elementor" opened an empty canvas and the
homepage disappeared. **Appearance → Theme Setup → The homepage** now writes
the homepage into the page first, band by band, in the order front-page.php
renders them and honouring the same switches, so the editor opens on the site
as it stands. A button there hands it back to the theme again; nothing but the
Elementor meta is touched either way.

Every band is now a widget, so the six that had none — the capabilities strip,
the intro statement, the AI section, Why Invergis, the digital capability cards
and the contact block — can be placed on any page like the rest.

Every other page was already editable: all five page templates defer to
Elementor content when a page has it.

### 1.2.3

The category filter bar is off the insights archive and the related strip is
off the article, leaving the archive as hero, cards and pagination, and the
article as header, image, body and tags. Careers keeps its own department
filter bar, and the services, industries and case-study pages keep their
related strips — only the insights ones came off.

### 1.2.2

Comments are off. This is a marketing site: an insight carries a byline and a
call to action, not a discussion. The templates render no thread, comments and
pings are closed at the source so a block or a plugin cannot open one, any
existing thread is hidden, and the Comments admin screen goes with it.
`comments.php` stays in the theme — nothing calls it, and it is what renders a
styled thread for a site that filters `invergis_comments_open` back to true.

An article also had three different measures down one page: the header in the
narrow container, the featured image breaking out to the full one, and the body
40px wider each side than the title above it, because `--iv-max-narrow` counts
its gutters and a bare `max-width` does not. All of it is one measure now.

### 1.2.1

Plain pages — the Privacy Policy, Terms of Use and Cookie Policy among them —
were served without `sections.css`, because the rule that decided when to load
it named the views that render a homepage-style section and missed the rest.
The breadcrumb lost its flex row and stacked one item per line, the page header
lost its spacing, and the closing call-to-action band rendered unstyled. It now
loads on every front-end view, and the chrome every template shares — the
breadcrumb, the page and article headers, the search results, the empty state —
has moved into `main.css`, where it belongs and where a missed view cannot
strand it again.

### 1.2.0

The capability cards, the two offices, and the five plugins the theme is built
to work with. Of these, only the capability summaries touch stored content: the
seven Digital Transformation summaries were rewritten, and a migration brings a
capability page's stored excerpt in line with the new text where that excerpt
is still the one the theme seeded. An edited excerpt is left alone.
