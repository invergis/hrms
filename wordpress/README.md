# Corporate website (WordPress)

The Invergis Enterprise theme used to live here, at
`wordpress/wp-content/themes/invergis/`. It now has its own repository:

**https://github.com/invergis/invergis-enterprise-theme**

It was extracted with `git subtree split`, so every commit that ever touched
the theme went with it — this is a move, not a copy, and nothing was lost. The
history is still in this repository too, up to the commit that removed it.

That repository is the theme itself: `style.css` sits at its root, which is
what WordPress expects, so it clones straight into `wp-content/themes/invergis`
or builds an installable zip with its own `tools/build-zip.sh`. Its README
carries the full documentation — what an administrator can edit, the "What We
Do" mega menu, the contact-form and SEO behaviour, the five plugins it knows
about, and the Elementor integration.

The marketing site and the HRMS application in `apps/` were never wired to each
other and deploy independently, which is what made the split clean.
