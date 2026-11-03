# Invergis Enterprise — WordPress theme

A production-ready WordPress theme for an enterprise IT services and digital
transformation company. It is a classic (PHP template) theme with Elementor
support layered on top, not a page-builder dependency: every page renders
correctly with no plugins installed, and Elementor takes over wherever an
editor chooses to use it.

---

## Upgrading

Upload the new version over the old one (Appearance → Themes → Add New → Upload
Theme) and load any wp-admin page once. Migrations run there, each gated so it
happens once and changes nothing on a site that has already had it.

Assets are versioned by file modification time, so nothing needs a cache purge
for the new CSS to take effect. If the site sits behind a page cache or CDN that
strips query strings, clear it after upgrading.

If **Appearance → Themes** still shows the old version number after an upload,
the upload did not replace the theme — WordPress refuses a zip whose version is
not newer than the installed one. Check the number there against the one in
`style.css` before looking for the change on the site.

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

---

## Installation

1. Copy `wp-content/themes/invergis/` into your WordPress installation.
2. Activate it under **Appearance → Themes**.
3. Activation imports the starter structure automatically. To re-run it (or to
   import records added later), go to **Appearance → Theme Setup** and press
   **Import starter content**. The importer never overwrites content that
   already exists.
4. Set **Settings → Permalinks** to *Post name* if the importer could not
   (it sets this automatically on a site that still uses plain permalinks).
5. Optional: install **Elementor** if you want to edit pages visually in the
   browser — see [Elementor](#elementor--editing-the-site-in-the-browser).

The importer creates:

| What | Where it lands |
| --- | --- |
| 10 services | `Services` post type, at `/services/<slug>/` |
| 6 industries | `Industries` post type, at `/industries/<slug>/` |
| Home, About Us, Our Approach, Work Culture, Contact Us, Careers, Privacy Policy, Terms of Use, Cookie Policy | Pages (Our Approach and Work Culture as children of About Us) |
| 6 insight categories and 3 starter articles | `Insights` post type |
| 2 sample vacancies | `Careers` post type |
| Primary and Legal menus, assigned to their locations | Appearance → Menus |

---

## What an administrator can change without touching code

Everything below is editable from wp-admin.

**Appearance → Customize → Invergis Theme**

| Section | Controls |
| --- | --- |
| Brand & Typography | Primary colour, dark section colour, typeface (Inter, Manrope, Plus Jakarta Sans, or a system stack that removes the Google Fonts request), inverted logo for the transparent header |
| Company Information | Legal name, phone, email, address, city/region/postcode/country, short description, LocalBusiness schema toggle |
| Social Profiles | LinkedIn, X, YouTube, Facebook |
| Header & Calls to Action | Button label and link, "Explore Our Services" target, header button toggle, header search toggle (both off by default), sticky header toggle, transparent-over-hero toggle |
| Mega Menus | Enable/disable; for What We Do and Industries: eyebrow, heading, intro paragraph, CTA label and how many records the menu carries; for Who We Are: heading, supporting line, link label and which insight to feature; plus the shared promo card (eyebrow, heading, text, CTA label and link, artwork). Clearing the promo heading hides that column. |
| Homepage Sections | Every heading and body paragraph, the introductions on the What We Do and Industries landing pages, plus a show/hide switch for each section. Two ship switched **off** — the row of service links inside the hero (*Show: Hero service links*) and the technology capabilities strip beneath it (*Show: Technology capabilities strip*) — because the navigation already reaches every service and both competed with the hero's own calls to action. Tick either to bring it back |
| About Page | The "About Us", "Our Core Values", "Our Approach" and "Work Culture" headings |
| Contact Form | Recipient address, success message, reCAPTCHA v3 keys, or a Contact Form 7 / WPForms / Elementor shortcode to use instead of the built-in form |
| Footer | Copyright line (`%year%` and `%company%` placeholders), footer CTA heading |
| SEO & Sharing | Theme SEO on/off, default sharing image, X handle |

Every default in that panel — including each homepage switch — comes from one
map, `invergis_setting_defaults()`, which the templates read too. A control
that states its own default would let the box and the page disagree, so none
of them does.

**Appearance → Site Identity** — logo, site title, favicon (site icon).

**Appearance → Menus** — six menu locations: Primary, Footer Company, Footer
Services, Footer Industries, Footer Resources and Legal. Footer columns fall
back to generated lists of services and industries when no menu is assigned, so
they are never empty.

**Appearance → Widgets** — two optional areas: *Footer Extra*, rendered above
the footer's legal bar, and *Insights Sidebar*, beside single insights. Both are
empty by design; the footer and the insight pages are fully laid out without
them.

Activating any theme makes WordPress map the previous theme's widgets into
whichever of the new theme's areas looks closest, which is how a stock install
ends up with Archives and Categories in a designed footer. The theme moves those
back out once, on first run: only the six widgets WordPress itself installs by
default, in both their legacy and block forms, and only to Inactive Widgets, so
nothing is lost. A widget you added is left where it is, and one you place
deliberately afterwards is never swept up.

**Posts screens** — Services, Industries, Insights, Case Studies, Careers,
Whitepapers and Inquiries each have their own admin menu.

---

## The mega menus

Three panels, in two shapes.

**What We Do** is a rail: ten practices, each with capabilities worth opening
up, so the menu names them all down one side and shows what the highlighted one
contains beside it.

**Industries** and **Who We Are** are lists: six sectors and four pages, short
and flat enough that a rail would be machinery around nothing. One layout
serves both — a lead pane naming the group, the links, and a featured insight.

What We Do and Industries are generated from their post type rather than from
menu items, so editing a service or an industry updates the menu, the homepage
grid, the footer and the mobile accordion at once. There is nothing to keep in
sync by hand.

**Who We Are** is the exception, and deliberately so: its links are pages that
belong together rather than a post type, so it is built from the menu itself —
whatever children that item has in Appearance → Menus. Add, rename, reorder or
remove one there and the panel follows. Out of the box that is About Us, Our
Approach, Work Culture and Careers.

**Attaching them to a menu item:** in Appearance → Menus, open *Screen Options*,
tick **CSS Classes**, and add `mega-menu` (services), `mega-menu-industries` or
`mega-menu-about` to the item. None of that is usually needed: an item pointing
at the services or industries archive opens that panel automatically, and an
item pointing at the About page opens the Who We Are panel as long as it has
children. A bare link to `/about/` with nothing under it stays a bare link.

**How many records each menu carries.** Customize → Mega Menus → *Services
shown in the menu* sets the number — **9 by default**, leaving the tenth service
to the "Explore all services" link at the foot of the rail. Set it to 0 to show
every record; Industries has the same control, set to 0 so all six sectors are
listed.

A record the menu leaves out is not hidden from the site: it keeps its page, its
card on the archive the CTA points at, its place in the footer, in search and in
the sitemap. The limit applies to the drawer as well as the panel, so the
navigation carries the same list at every breakpoint.

### The What We Do panel — a rail, a detail panel and a promo card

- **Left rail** — every service the menu carries, as a row: its icon, its name
  and a chevron. The row you are on is tinted and carries a brand-coloured edge.
  Below the list, separated by a hairline, is "Explore all services".
- **Centre** — what the highlighted service actually contains: its icon and name
  as a link to its page, then its capabilities in two columns, each deep-linking
  to its anchor on that page. A service with nothing itemised yet shows its
  summary instead of an empty column.
- **Right** — a promo card: artwork above an eyebrow, heading, line of copy and
  a link, all editable in the Customizer. Set no image and it falls back to a
  branded panel rather than a hole. It yields its column below 1500px, where the
  detail's two columns of links also become one.

**The rail is navigation first.** Every entry is a real link to its service's
page, so the menu works as navigation before any switching does. The detail
beside it is a preview of what that page holds: `assets/js/mega.js` swaps it as
the pointer or the keyboard moves down the rail, and leaving the menu resets it,
so it opens the same way every time rather than wherever the last visit stopped.
Only the visible panel's links are in the tab order — the rest carry `hidden`,
which takes them out of the accessibility tree entirely.

With no scripting the first record's panel stands and the rail still links
every record, so nothing is unreachable: the capabilities of the others are on
the pages the rail points at.

### The list panels — Who We Are and Industries

Three regions, all from places an administrator already edits:

- **Left** — a heading, a line of supporting copy and a link to the full list
  (*Learn more* / *Explore all industries*). All three are in Customize → Mega
  Menus.
- **Centre** — the links and nothing else: names, in columns sized to how many
  there are, so the last row is never a single orphan — four go two-by-two,
  five or more go three across, three or fewer sit on one row. The link you are
  on is marked, with `aria-current`. A Who We Are menu item with a Description
  written in Appearance → Menus shows it under the label; nothing else does.
- **Right** — a featured insight: its title, image, category and a link. By
  default this is the most recently published insight, so the menu stays current
  on its own; pin a specific one in Customize → Mega Menus → *Featured insight*.
  A pinned insight that is later unpublished falls back to the most recent
  rather than leaving a hole, and an insight with no image gets a branded panel.

**The drawer is unchanged by either.** Who We Are is an ordinary accordion of
the same four links, because they are real menu items already; Industries still
expands each sector to its solutions, which is worth keeping where there is room
to scroll even though the panel no longer shows them.

**Behaviour** — opens on hover and on focus, closes on Escape, on outside click
and when focus leaves. `aria-expanded` and `aria-controls` are maintained by
`assets/js/navigation.js`. Below 1200px neither mega menu is used: the drawer
renders the same records as a nested accordion, each expanding to that record's
capabilities (services) or solutions (industries).

**Two things the trigger used to get wrong**, both from `focusin` opening the
panel before the event that was meant to control it arrived. Pressing the
chevron focuses it, which opened the panel, and the click that followed found it
open and closed it again — so a click did nothing, and left the panel suppressed
until the pointer moved away. Escape had the mirror problem: it closed the panel
and handed focus back to the trigger, which reopened it. The click now acts on
the state from before the press, and the Escape focus hand-back is flagged so it
does not count as a fresh focus.

---

## Header

A solid white bar on every page: the logo on the left and uppercase
letter-spaced navigation aligned to the right. Dropdown chevrons stay invisible
until an item is hovered or focused, so the row reads as clean type at rest
while keeping a visible affordance the moment someone engages with it.

**Search and the button are off by default.** Customize → Invergis Theme →
Header has a toggle for each. Turning the button on puts it in the desktop bar
*and* the mobile drawer's footer, so the two never disagree; turning search on
adds the toggle and the panel that drops from the header. With both off the
navigation takes the right edge rather than centring against empty space —
`.site-header__inner--bare` carries that. The search results page and its form
are unaffected either way.

The desktop navigation gives way to the drawer at **1200px** rather than the
more common 1024px: six uppercase items and a client-supplied company name need
the room, and cramming them produces a worse header than switching to the drawer
early. The stylesheet and `navigation.js` share that number — change both
together if you move it.

**Transparent variant.** Customize → Invergis Theme → Header has a
*Transparent header over dark heroes* toggle. Turned on, the header sits over
the hero with white navigation and turns into the solid white bar on scroll;
hero padding adjusts automatically. It is off by default.

---

## Homepage services and industries sections

The two primary routes into the site. Both read from their post type, so
publishing or reordering a record updates the grid with no template change, and
both are the **same component** — `template-parts/cards/tile.php`, rendered
through thin `cards/service.php` and `cards/industry.php` wrappers.

The component has two presentations, chosen with a `variant` argument:

- **`media`** (services) — artwork above a tinted label bar carrying just the
  name. Image-led and visual.
- **`detail`** (industries) — icon tile, name, a line of context and an
  "Explore →" affordance. Compact and informative.

Change the card once and both grids move together; switch a grid between
presentations with one argument.

**The whole card is one link** in both presentations. A single anchor carries
the accessible name ("Explore Cloud Transformation & Infrastructure") and its
stretched pseudo-element covers the card, so artwork, title and label all
activate the same target. No nested links, keyboard-activatable, visible focus
ring.

Hover, identical in both: the card lifts 4px, the artwork scales, a shadow
appears — on a 300ms ease.

### The services grid

Four cards on the first row, three on each row below. The first row is squarer
(5:4) and the rows beneath are letterboxed (16:9), which is what gives the grid
its change of pace. Every row stays full — ten across three columns would
strand a card, so three columns is skipped.

Its header is a split layout: copy on the left, an outlined pill call to action
set against it on the right, with a rule marking the eyebrow. The section
carries a deeper blue wash and a set of arcs in the corner so the page's primary
block has more presence than a flat fill.

| Width | Services (10) | Industries (6) |
| --- | --- | --- |
| ≥ 1200px | 4 / 3 / 3 asymmetric | 3 |
| 641–1200px | 2 | 2 |
| ≤ 640px | 1 | 1 |

### Artwork

Every service and industry ships with its own illustration, in
`assets/images/records/<slug>.svg` — a shared visual language (navy ground,
faint mesh, a glow) with a motif drawn from the record it belongs to, so a grid
reads as one family rather than a wall of flat colour.

**They are placeholders, not photography.** They are drawn, not licensed stock,
so they are safe to ship and to publish — but the intent is that real
photography replaces them. **Set a featured image on a service or an industry
and it takes over that record everywhere**: the homepage grids, both archives
and the related blocks on detail pages. Nothing else changes, and removing the
image puts the illustration back.

A record the theme ships no artwork for — one an administrator adds — falls back
to a tinted panel carrying its mark, so a new service never renders an empty
box. Label tints rotate through four soft neutrals either way.

On the light sections where these cards also appear — the archives and the
"related" blocks on detail pages — they take a visible border instead of the
edge that only reads against navy.

**Stacked dark sections.** Where two dark sections meet, the second takes the
raised navy and a hairline so they read as layers rather than one block. Sibling
selectors drive this, so it stays correct however sections are reordered or
switched off in the Customizer.

---

## The Overview section

One part — `template-parts/service/overview.php` — serves four places: service
pages, industry pages and the What We Do and Industries landing pages. A label
set against an introduction, in the page's own body type rather than an enlarged
lead, so the introduction reads in the same voice as the copy around it.

Detail pages take their copy from the record's **Overview** field and append
whatever is in the page body underneath. The two landing pages take theirs from
Customize → Homepage Sections.

**One paragraph, not two.** The importer seeds a service's overview into its
page body as well, so a page nobody has edited held the same sentence twice —
once as the styled introduction, once as editor content. The section now
compares the two with tags stripped, entities decoded and whitespace collapsed,
and appends the body only when it says something else. A body the client wrote
always renders.

---

## Service page sections

Two sections beyond the grids carry the argument for the work itself.

### Today vs what it takes

A single service page section, on the record's `contrast` field: one row per
line, `What teams run into today | What it actually takes`. Each pair is one
argument, so the two halves live in one field rather than in two lists that
could drift apart in length, and every row is placed on a shared grid row — the
pair stays level however far either line wraps.

The columns are separated by a rift graphic that spans the whole block. It is
decoration: everything the section says is in the two lists, so it is hidden
from assistive technology and dropped below 900px, where the columns stack and
each heading leads its own list again.

A row missing either half is skipped, and the section hides itself when none
remain — so a half-finished edit degrades to a shorter section, never a broken
one. Clearing the field restores the wording the theme ships for that service,
the same as every other structured field.

### The services explorer

On the services archive, below the grid: a tab per service, each panel a
summary beside the first four capabilities, with a link through to the full
page and each capability deep-linking to its anchor there.

Ten practices overflow the strip on most screens, so it scrolls horizontally
with a fade on the right edge as the only clue there is more. The strip follows
the ARIA tabs pattern — one stop in the tab order, arrow keys to move, Home and
End to jump — and `assets/js/tabs.js` is loaded only on that one view.

Every panel is rendered server-side. The inactive ones carry `hidden` so the
page paints in its final state rather than flashing all ten, and a `noscript`
rule releases them again when the script cannot run: without JavaScript the
strip is dropped and the whole set is readable as a plain stack.

> One trap worth knowing if you restyle this: `.stack__panel` sets `display`,
> and a class selector beats the user-agent's `[hidden] { display: none }`. The
> stylesheet restates that rule, or every panel would render at once.

---

## Who We Are

Three pages, grouped under **Who We Are** in the primary navigation:

| Page | URL | Template |
| --- | --- | --- |
| **About Us** | `/about/` | `template-about.php` |
| **Our Approach** | `/about/our-approach/` | `template-approach.php` |
| **Work Culture** | `/about/work-culture/` | `template-culture.php` |

The two sub-pages are children of About in WordPress, not just in the menu, so
their URLs nest, their breadcrumbs read *Home › About Us › Our Approach*, and
**Who We Are** stays lit in the navigation while you are on either of them.
Careers sits in the same menu group but remains a top-level page, because it is
linked from the footer and from campaigns as `/careers/`.

Each page takes the page's own title and excerpt for its hero, and renders
whatever is typed into the page body in an *In practice* section after the main
content — so all three stay editable without code.

### About Us

`page-templates/template-about.php`, assigned to the seeded **About Us** page.
Each section is its own part under `template-parts/about/`, so one can be
reordered or dropped without touching the others:

| Section | What it carries |
| --- | --- |
| **About Us** | Who we are, in three paragraphs, set against its heading — plus the figures that make it concrete, and the page's own editor content |
| **Our Vision / Our Mission** | One dark section, two panels: they only mean anything as a pair, so they share a row and a rule rather than being two sections |
| **Our Core Values** | Six numbered commitments, each with an icon and a paragraph |
| **How We Work** | Two cards linking on to Our Approach and Work Culture, so the page hands off rather than repeating them. A card only appears if its page does |

The page then closes with the industries grid and a call to action.

### Our Approach

`page-templates/template-approach.php`, rendering
`template-parts/about/approach.php`, at `/about/our-approach/`.

The homepage and service pages carry a compact timeline that answers *what are
the stages*. The About page answers the question a buyer actually has: what
happens inside each stage, and what am I holding at the end of it. So each of
the five phases gets its own card with

- the phase number and how long it typically runs,
- a paragraph on what the phase actually involves, and
- **what you leave the phase with** — three concrete outputs, because a phase
  nobody can name the output of is a phase that cannot be held to anything.

An index runs alongside on desktop, sticky, so the shape of the whole stays
visible while reading one part of it. It marks the phase you are reading:
`assets/js/approach.js` tracks the last phase whose card has crossed a reading
line below the header. The index is decorative — it repeats headings that
follow it, so it is `aria-hidden` and its links are out of the tab order.
Below 1024px it steps aside and the phases take the full width.

Nothing here is hidden to begin with, so without JavaScript every phase is
still on the page and the index links still jump to them; only the marker stops
moving.

**Editing it.** Both renderings read one list — `invergis_default_approach()`
in `inc/content-defaults.php`, filtered by `invergis_default_approach` — so a
phase is edited once and the timeline and the detailed section stay in step.
The timeline reads `number`, `title` and `text`; this section also reads
`marker`, `lead` and `outputs`. The heading is in Customize → About Page.

### Work Culture

`page-templates/template-culture.php`, rendering
`template-parts/about/culture.php`, at `/about/work-culture/`.

Six pillars of how the team operates. The hero leads with **See open
positions**, so the section's own copy of that link is suppressed here — the
part takes `link => false` for exactly that. Copy lives in
`invergis_default_culture()`, filtered by `invergis_default_culture`; the
heading is in Customize → About Page.

### Upgrading a site that predates the split

Our Approach and Work Culture used to be sections of the About page. A
migration creates both pages, gives them their templates, and adds them to the
primary menu under whichever top-level item points at the About page — matched
on that, not on the label, so a renamed item is still found. The Who We Are
children are then put in reading order.

It runs once and nothing it does overwrites: a page already at either slug is
left alone, a menu item already pointing at one is not duplicated, a child the
client added keeps its place after the theme's own, and a menu the theme does
not recognise is left untouched rather than guessed at.

**What an editor can change.** The three section headings are in Customize →
About Page. Anything typed into the page itself renders inside the *About Us*
section, beneath the narrative — so a client can add paragraphs, blocks or an
Elementor layout without code. The narrative, figures, vision, mission, values
and culture copy live in `inc/content-defaults.php` behind four filters —
`invergis_default_about`, `invergis_default_values`,
`invergis_default_culture` and `invergis_default_approach` — so a child theme
can replace any of them.

**Upgrading an existing site.** The About page used to be plain prose with the
approach steps written into the body, which the template now renders itself. A
migration assigns the template and clears that body — but only where it is
still the exact text the theme wrote. A page an editor has touched keeps its
content, and one already given a template of its own is left alone.

---

## Capability pages

Every capability a service lists has a page of its own at
`/services/<service>/<capability>/` — 93 of them — reached from the card grid
on the service page, from the What We Do mega menu, and from the services
explorer.

**The grid** (*Capabilities — What we deliver*) is one card per capability:
its icon, its number, its name and the summary line, with an arrow marking it
as a way through. Five accent colours cycle so neighbouring cards never match;
each is dark enough to carry its own number on white and a white icon on its
tile, which the contrast suite checks for all five. A capability with no page
written for it still gets a card — without the link and the arrow — and keeps
the anchor id the mega menu used before these pages existed.

**Icons** are assigned per capability in `invergis_capability_icon_map()`.
They are not derived, because deriving them does not work: a service's
capabilities all share its vocabulary, so keyword matching gave Managed IT
Services the same icon ten times. A capability that is not in the map falls
back to a keyword match and then to the service's own icon, so one added later
still gets something sensible. Each carries a summary, an overview paragraph, what the engagement
covers, what the client is left with, and links across to the rest of that
practice.

**Why a post type rather than child services.** Capabilities are the
`capability` post type, so nothing that lists services has to filter them out.
Their post names are stored prefixed with the service (`cloud-cloud-strategy`)
because post names are unique per type and a capability can genuinely belong to
two services — Cloud Strategy is offered by both Cloud Transformation and IT
Consulting. Six capabilities are shared that way, and each gets its own page
written from that service's angle. The URL shows only the readable half.

**Routing.** A rewrite rule maps `/services/<service>/<capability>/` to the
prefixed name, added at the top so it beats the page catch-all, and skipping
the segments WordPress reserves so archive pagination, feeds and attachments
still work. Permalinks are built by `invergis_capability_link()`.

**Content** lives in `inc/capabilities.php`, keyed by service slug then by
capability name exactly as the service lists it — so the two cannot drift. A
capability renamed in the service's list but not here simply has no page, and
every link to it falls back to its anchor on the service page, which is what
those links did before these pages existed. Filter it with
`invergis_capability_content`.

**Seeding** is idempotent in both directions: `invergis_seed_capabilities()`
creates only what is missing, so editorial changes stand and a capability whose
detail is written later gets its page on the next admin load. Nothing is
deleted — a capability dropped from a service keeps its page until somebody
removes it deliberately.

---

## Editing a service or industry

Each record has a **Service Details** / **Industry Details** box. List fields
take one item per line; the two-column fields take `Title | Description` rows.

| Field | Where it appears |
| --- | --- |
| Short navigation title | Footer, mobile accordion, cards |
| Icon | Cards, mega menu rows, hero pillars |
| Tagline | Industry cards, industry mega rows, page hero |
| Overview | First paragraph of the detail page |
| Capabilities | Mobile accordion links and the capability grid (each gets an anchor) |
| Technology areas | Dark technology section |
| Business benefits / Solutions | Benefit and solution cards |
| Today vs what it takes | The contrast section on the service page |
| Challenges, Use cases | Industry pages |
| Industries served | Filters the service page's industries block; empty lists them all |
| Related case studies | Renders a case study block on the service page; empty hides it |

The editor content itself is appended below the overview, so long-form copy,
blocks or Elementor layouts can be added on top of the structured fields.

---

## Contact form

The built-in form posts to `admin-post.php` and is protected by a nonce, a
honeypot, a minimum completion time, a per-IP rate limit and optional reCAPTCHA
v3. Submissions are stored as private **Inquiries** before the notification
email is sent, so a mail failure never loses a lead. Inquiry records are not
publicly queryable.

To use a form plugin instead, paste its shortcode into
**Customize → Contact Form → Form plugin shortcode**.

With CleanTalk active, every submission that passes those checks is also sent to
it for a verdict; any other spam service can be hooked onto the
`invergis_inquiry_is_spam` filter.

Place the form anywhere with `[invergis_contact_form heading="…" text="…"]`.

---

## Plugins

The theme is complete on its own — nothing below is required for the site to
work. Each one covers something a theme should not do for itself, and the theme
already knows how to work with it.

**Appearance → Theme Setup** lists all five with their status and an Install or
Activate button, so none of them has to be found by name. A dismissible notice
points there while any is inactive.

| Plugin | What the theme does with it |
| --- | --- |
| **Elementor** | Hands every page, service, industry, insight, case study, job and whitepaper over to it, and seeds Elementor's global colours and fonts from the brand settings. See the section below. |
| **Contact Form 7** | Styles its fields, layout, submit button and validation messages to match the built-in form. The stylesheet loads only on a page that has a form. Add `class:half` to a field to set it in a two-column row. |
| **Spam protection, Anti-Spam, FireWall by CleanTalk** | Submits every inquiry for a verdict before it is stored, through CleanTalk's `apbct_base_call()`. The honeypot, minimum completion time and per-IP rate limit run first and are not replaced. CleanTalk's own **custom contact forms** setting also covers this form, so protection does not depend on the bridge. |
| **Google Analytics for WordPress by MonsterInsights** | Nothing, deliberately. The theme prints no tracking of its own, so there is nothing to switch off and no risk of counting a visit twice. |
| **LiteSpeed Cache** | Marks any page carrying the inquiry form as uncacheable, so its nonce is never served stale, and purges the cache when a service, capability, industry, insight, case study, job, whitepaper or page is saved. |

Every call into a plugin is behind a `function_exists` or `defined` check, so
with the plugin absent — or renamed upstream — the theme falls back to what it
does without it rather than failing.

To hook a different spam service, filter `invergis_inquiry_is_spam`. To tell
another page cache about the form, hook `invergis_inquiry_form_rendered`.

---

## Elementor — editing the site in the browser

Elementor is optional: every page on this site is already built and will keep
working without it. Install it when you want to lay pages out visually rather
than through the Customizer and the page editor.

### Setting it up

1. In **wp-admin → Plugins → Add New**, search for **Elementor** (by
   elementor.com) and click *Install Now*, then *Activate*. The free plugin is
   enough for page editing; Elementor **Pro** is only needed for the header,
   footer and template locations listed below.
2. Visit **wp-admin** once after activating. The theme does its own setup on
   that first admin page load — there is nothing to click.
3. Open any page and press **Edit with Elementor**.

That first admin load does two things, each exactly once:

- **Seeds the kit.** The theme's brand palette and typography are written into
  Elementor's Global Colors and Global Fonts, and the container width is set to
  1320px to match the theme's own container. Change a colour in
  **Elementor → Site Settings** afterwards and the theme never overwrites it.
- **Turns on the builder for the theme's own post types**, so services,
  industries, insights, case studies, jobs and whitepapers all get an *Edit with
  Elementor* button — not just Pages and Posts. If you would rather some of them
  stayed out of the builder, untick them under **Elementor → Settings → General
  → Post Types**; the theme will not turn them back on.

### What happens when you build a page in Elementor

A page built with Elementor takes over its whole template. The theme's own
sections step aside rather than being squeezed in around the builder's canvas —
this holds for the front page, service and industry pages, and for the Contact,
Careers, About and Full-width page templates. Delete the Elementor layout and
the theme's original page comes back, because the theme's content lives in the
record's own fields, not in the Elementor layout.

The header and footer stay under the theme's control and keep the mega menu, so
navigation is consistent across pages whether or not they were built in
Elementor.

### The theme's own widgets

Search for **Invergis** in the Elementor panel. The category holds Enterprise
Hero, Service Cards, Industry Cards, Insight Cards, Job Cards, Approach
Timeline, Our Approach (detailed), CTA Band and Inquiry Form. Each one renders the very same template
part the PHP templates use, reading the same services and industries you edit in
wp-admin — so a section dropped into Elementor looks identical to one the theme
rendered, and updating a service updates both.

### With Elementor Pro

Pro adds the Theme Builder, and the theme registers all the core theme
locations for it: header, footer, single and archive. Build a template there and
it replaces the theme's version of that part.

### If you would rather not use Elementor

Nothing needs to change. Deactivating the plugin leaves every page as it is,
except pages you actually built in Elementor — those fall back to the theme's
own layout for that template.

---

## Performance notes

- Two stylesheets. `main.css` (design system, header, mega menu, footer, cards)
  loads everywhere; `sections.css` loads only on templates that render marketing
  sections.
- Every script is deferred. Only navigation and the mega-menu rail load on
  every page; the form, the reveal observer, the services explorer and the Our
  Approach index each load only where they are used.
- Stylesheets and scripts are versioned by their own modification time, not by
  the theme version, so a browser, page cache or CDN holding the previous file
  is handed a new URL the moment the file changes. Without that, new markup can
  arrive styled by old CSS after an upgrade.
- Icons are emitted once as an SVG sprite and referenced by `<use>`.
- Google Fonts are preconnected and `display=swap`; choosing the system stack in
  the Customizer removes the request entirely.
- Images use `loading="lazy"` and `decoding="async"`, with `fetchpriority="high"`
  on above-the-fold artwork. The hero visual is inline SVG, not a photograph.
- No jQuery, no build step, no external runtime dependency.

---

## Structure

```
invergis/
├── style.css                 Theme header only; CSS lives in assets/
├── functions.php             Bootstrap; loads inc/
├── header.php footer.php     Chrome
├── front-page.php            Homepage section flow
├── page.php single.php archive.php index.php search.php 404.php
├── single-service.php archive-service.php
├── single-capability.php  One page per capability, under its service
├── single-industry.php archive-industry.php
├── single-insight.php archive-insight.php
├── single-job.php archive-job.php
├── single-case_study.php comments.php sidebar.php searchform.php
├── page-templates/           About, Our Approach, Work Culture, Contact, Careers, Full Width
├── template-parts/
│   ├── header/   branding, mobile nav
│   ├── home/     the homepage sections, each individually switchable
│   ├── cards/    service, industry, insight, job, case study
│   ├── about/    story, vision & mission, values, culture, approach, more
│   ├── service/  overview, contrast, capabilities, stack, technology, benefits…
│   ├── industry/ challenges, solutions, use cases, benefits, related
│   └── footer/   link column
├── inc/
│   ├── content-defaults.php  Seed data for services and industries
│   ├── content.php           Normalized read layer over the CPTs
│   ├── capabilities.php      What sits behind each capability name
│   ├── cpt.php               Post types and taxonomies
│   ├── customizer.php        Settings
│   ├── template-tags.php     Shared helpers and the settings default map
│   ├── icons.php             SVG sprite
│   ├── mega-menu.php         Both mega menus and the mobile accordion
│   ├── nav-walkers.php       Menu walkers and the no-menu fallback
│   ├── meta-boxes.php        Editorial fields
│   ├── contact-form.php      Form, validation, storage, notification
│   ├── seo.php               Meta tags, Open Graph, JSON-LD
│   ├── elementor.php         Locations, kit seeding, widget registration
│   ├── elementor-widgets.php Widget classes
│   ├── plugins.php           The recommended plugins, their status and install links
│   ├── integrations.php      How the theme behaves when they are present
│   └── seed.php              Starter content importer and setup screen
└── assets/{css,js,images}   images/records/ holds one illustration per record
                          images/why.svg is the Why Us column illustration
                          css/contact-form-7.css loads only where a CF7 form is
```

---

## Extending

Filters: `invergis_services`, `invergis_industries`, `invergis_setting_defaults`,
`invergis_icon_paths`, `invergis_fallback_menu_items`, `invergis_needs_sections`,
`invergis_has_transparent_header`, `invergis_page_has_form`,
`invergis_free_email_domains`, `invergis_recaptcha_threshold`,
`invergis_recommended_plugins`, `invergis_offices`,
`invergis_inquiry_is_spam` (`$is_spam`, `$values`).

Comments: `invergis_comments_open` — return true to put comments back.
Homepage hand-over: `invergis_homepage_elementor_data` — the element data the
homepage is built from.
Byline: `invergis_article_author` (`$author`, `$post_id`).

Actions: `invergis_inquiry_submitted` (`$values`, `$inquiry_id`),
`invergis_inquiry_form_rendered` (fired as a form is about to render, for page
caches).

Child themes can override any file in `template-parts/` or `page-templates/`
through the normal template hierarchy.
