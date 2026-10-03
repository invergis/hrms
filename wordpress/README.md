# Corporate website (WordPress)

This directory holds the public marketing website, which is separate from the
HRMS application in `apps/`. It is a standard WordPress content directory, so it
drops straight into a WordPress installation:

```
wordpress/wp-content/themes/invergis/
```

Copy that folder into your site's `wp-content/themes/`, activate it under
**Appearance → Themes**, and the starter content imports itself.

Plugins are not committed here. They are installed from wordpress.org, which is
how they stay patched. The theme knows about five of them — Elementor, Contact
Form 7, Spam protection by CleanTalk, MonsterInsights and LiteSpeed Cache — and
lists them under **Appearance → Theme Setup** with an Install or Activate button
for each, so none has to be found by name. None is required: the site is
complete without any of them.

See [`wp-content/themes/invergis/README.md`](wp-content/themes/invergis/README.md)
for the full documentation: what an administrator can edit, how the "What We Do"
mega menu is driven, the contact-form and SEO behaviour, what the theme does with
each of those plugins, and the Elementor integration.

Nothing here is wired to the HRMS app — the two deploy independently.
