<?php
/**
 * Starter content importer.
 *
 * Turns the bundled defaults into real, editable database records: every
 * service and industry becomes a post, the site structure becomes pages, and
 * the navigation menus are built and assigned. It runs once on activation and
 * can be re-run from Appearance → Theme Setup; it never overwrites a record
 * that already exists, so re-running is safe.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * One-time content migrations for sites seeded by an earlier version.
 *
 * The importer deliberately never overwrites existing records, so a slug that
 * changes after launch needs an explicit, idempotent migration or a live site
 * keeps serving the old URL.
 */
function invergis_run_migrations() {
	if ( get_option( 'invergis_migrations' ) === INVERGIS_VERSION ) {
		return;
	}

	// The staff augmentation service now lives at /services/it-staff-augmentation/.
	$old = get_page_by_path( 'staff-augmentation', OBJECT, 'service' );
	$new = get_page_by_path( 'it-staff-augmentation', OBJECT, 'service' );

	if ( $old && ! $new ) {
		wp_update_post(
			array(
				'ID'        => $old->ID,
				'post_name' => 'it-staff-augmentation',
			)
		);
		flush_rewrite_rules();
		$new = get_post( $old->ID );
	}

	// Refresh that service's summary, but only where it still holds the exact
	// text this theme seeded — an edited excerpt is the client's and stands.
	if ( $new ) {
		$superseded = 'Contract, contract-to-hire and direct placement of specialized technology talent — individually or as dedicated delivery teams.';

		if ( trim( $new->post_excerpt ) === $superseded ) {
			wp_update_post(
				array(
					'ID'           => $new->ID,
					'post_excerpt' => __( 'Experienced technology professionals who integrate seamlessly with your teams, accelerate delivery and provide the specialized skills you need when you need them.', 'invergis' ),
				)
			);
		}
	}

	// Earlier seeds skipped any page whose slug was already taken, so on a site
	// where WordPress had created its stock draft Privacy Policy the footer
	// linked to an unpublished page. Publish it; its content is left alone.
	$privacy = get_page_by_path( 'privacy-policy' );

	if ( $privacy && 'draft' === $privacy->post_status ) {
		wp_update_post(
			array(
				'ID'          => $privacy->ID,
				'post_status' => 'publish',
			)
		);
	}

	// Activating a theme makes WordPress map the previous theme's widgets into
	// this one's areas, which drops the stock Archives and Categories into the
	// designed footer. Take them back out.
	invergis_clear_mapped_default_widgets();

	// Manufacturing and Professional Services were dropped from the industries
	// the theme ships. Removing them from the bundled defaults is not enough on
	// a seeded site: the posts exist, and the read layer merges posts over
	// defaults, so they would keep appearing.
	invergis_retire_industries( array( 'manufacturing', 'professional-services' ) );

	// The dark section colour is now #071F3D, and every dark band on the site
	// shares it. A site holding one of the colours this theme used to ship as
	// a stored setting would keep rendering that instead, so move it across —
	// but only where it is exactly a colour we shipped. A colour the client
	// chose in the Customizer is theirs and stands.
	$superseded_darks = array( '#071a2b', '#1c242c' );
	$stored_dark      = strtolower( (string) get_theme_mod( 'invergis_color_dark', '' ) );

	if ( in_array( $stored_dark, $superseded_darks, true ) ) {
		set_theme_mod( 'invergis_color_dark', '#071F3D' );
	}

	// The AI section's heading now carries a pipe marking where the accent
	// colour starts, the way the Why Us heading does. Add it where the stored
	// heading is still the exact text this theme shipped; an edited heading is
	// the client's and is left to render in one colour.
	if ( "Build What's Next With AI" === (string) get_theme_mod( 'ai_heading', '' ) ) {
		set_theme_mod( 'ai_heading', "Build What's Next With|AI" );
	}

	// The About page used to be plain prose; it now has a template carrying the
	// narrative, vision, mission, values and culture. Point it at the template,
	// unless the page has since been given one of its own.
	$about = get_page_by_path( 'about' );

	if ( $about && ! get_post_meta( $about->ID, '_wp_page_template', true ) ) {
		update_post_meta( $about->ID, '_wp_page_template', 'page-templates/template-about.php' );

		// That body is now in the template, so leaving it would print the
		// narrative and the approach steps twice. Clear it only where it is
		// still the exact text this theme wrote — an edited page is the
		// client's and stands.
		if ( trim( $about->post_content ) === trim( invergis_legacy_about_content() ) ) {
			wp_update_post(
				array(
					'ID'           => $about->ID,
					'post_content' => '',
				)
			);
		}
	}

	// Services seeded before the "today vs what it takes" section existed have no
	// stored rows, so their editor screen would show an empty field while the
	// page rendered the bundled wording. Write the defaults in once.
	invergis_backfill_contrast_meta();

	// Sites seeded before the importer set pretty permalinks up front captured
	// their navigation in the ?post_type= form. Repair any URL still in it —
	// including the stored Services CTA, which is now resolved live instead.
	invergis_repair_plain_permalink_urls();

	// Our Approach and Work Culture were sections of the About page; they are
	// pages of their own now, so a site seeded before that needs them created
	// and put in the navigation.
	invergis_add_about_subpages();

	// Capabilities have pages of their own now. Safe to call on every upgrade:
	// it only creates the ones that are missing.
	invergis_seed_capabilities();
	flush_rewrite_rules( false );

	// The capabilities strip under the hero is off by default now. A site that
	// stored the old default would otherwise keep showing it.
	invergis_retire_capabilities_strip();

	// Seven capability summaries were rewritten. The cards read the live text,
	// but a capability's own page and its meta description read the stored
	// excerpt, which seeding never rewrites.
	invergis_refresh_capability_excerpts();

	// The sample case studies, for a site seeded before the page existed. They
	// are drafts, so nothing appears on the site until someone publishes one.
	invergis_seed_case_studies();

	update_option( 'invergis_migrations', INVERGIS_VERSION );
}
add_action( 'admin_init', 'invergis_run_migrations', 5 );

/**
 * Bring a capability's stored excerpt back in line with the written summary.
 *
 * Seeding creates a capability page once and never touches it again, which is
 * what protects an edited page — but it also means a rewritten summary reaches
 * the card (which reads the content layer) and not the page's own hero or its
 * meta description (which read the stored excerpt).
 *
 * Only an excerpt that still holds, word for word, the text this theme seeded
 * is replaced. An excerpt the client has edited is theirs and stands, the same
 * rule the staff-augmentation summary follows above.
 */
function invergis_refresh_capability_excerpts() {
	// Keyed by capability post name; the value is the superseded text.
	$superseded = array(
		'digital-transformation-digital-strategy'          => 'Decide what to change, in what order, and what it has to be worth.',
		'digital-transformation-legacy-modernization'      => 'Move off systems that still work but cost too much to keep.',
		'digital-transformation-application-modernization' => 'Rebuild the applications the business depends on, without a big-bang release.',
		'digital-transformation-process-automation'        => 'Take the manual steps out of the work, starting with the ones that cost most.',
		'digital-transformation-technology-modernization'  => 'Bring the platform underneath the applications up to something current.',
		'digital-transformation-digital-operating-models'  => 'Change how teams are organised, so the technology change holds.',
		'digital-transformation-enterprise-transformation' => 'Run the whole programme — technology, process and people — to a measured end.',
	);

	foreach ( $superseded as $slug => $old ) {
		$post = get_page_by_path( $slug, OBJECT, 'capability' );

		if ( ! $post || trim( (string) $post->post_excerpt ) !== $old ) {
			continue;
		}

		$name    = str_replace( 'digital-transformation-', '', $slug );
		$current = '';

		foreach ( invergis_capability_content()['digital-transformation'] as $capability => $detail ) {
			if ( sanitize_title( $capability ) === $name ) {
				$current = $detail['summary'];
				break;
			}
		}

		if ( $current && $current !== $old ) {
			wp_update_post(
				array(
					'ID'           => $post->ID,
					'post_excerpt' => $current,
				)
			);
		}
	}
}

/**
 * Turn off the capabilities strip on a site that stored the old default.
 *
 * The strip under the hero used to be on out of the box. The theme now ships
 * with it off, but a site whose Customizer has a stored value for it would
 * keep the old one — so the stored value is cleared and the new default
 * applies.
 *
 * Runs once and records that it has, so an administrator who switches the
 * strip back on keeps it.
 */
function invergis_retire_capabilities_strip() {
	if ( get_option( 'invergis_capabilities_strip_retired' ) ) {
		return;
	}

	remove_theme_mod( 'invergis_show_capabilities' );
	update_option( 'invergis_capabilities_strip_retired', INVERGIS_VERSION );
}

/**
 * Create the pages that now sit under Who We Are, and link them from the menu.
 *
 * The About page used to carry Our Approach and Work Culture as sections. They
 * are pages of their own now, so an existing site needs them made, given their
 * templates, and added to the primary menu under Who We Are — otherwise the
 * About page would simply lose two sections and gain nothing.
 *
 * Runs once. Nothing here overwrites: a page at either slug is left exactly as
 * it is, and a menu item already pointing at one is not duplicated.
 */
function invergis_add_about_subpages() {
	if ( get_option( 'invergis_about_subpages' ) ) {
		return;
	}

	$about = get_page_by_path( 'about' );

	// No About page means this site was never seeded by this theme; the
	// importer will create the whole set together.
	if ( ! $about ) {
		return;
	}

	foreach ( invergis_about_subpages() as $slug => $page ) {
		if ( invergis_about_subpage_url( $slug ) ) {
			continue;
		}

		$post_id = wp_insert_post(
			array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_title'   => $page['title'],
				'post_name'    => $slug,
				'post_parent'  => $about->ID,
				'post_excerpt' => $page['excerpt'],
				'post_content' => $page['content'],
			),
			true
		);

		if ( ! is_wp_error( $post_id ) ) {
			update_post_meta( $post_id, '_wp_page_template', $page['template'] );
		}
	}

	invergis_add_about_subpages_to_menu();

	update_option( 'invergis_about_subpages', INVERGIS_VERSION );
}

/**
 * Put the two pages in the primary menu, under the Who We Are item.
 *
 * The item to nest them under is the top-level one pointing at the About page
 * — not matched on its label, which a client may well have renamed. If there
 * is no such item the menu is one somebody has rearranged, and adding to it
 * would be guessing, so nothing is added.
 */
function invergis_add_about_subpages_to_menu() {
	$locations = get_theme_mod( 'nav_menu_locations' );
	$menu_id   = is_array( $locations ) && ! empty( $locations['primary'] ) ? (int) $locations['primary'] : 0;

	if ( ! $menu_id || ! wp_get_nav_menu_object( $menu_id ) ) {
		return;
	}

	$items = wp_get_nav_menu_items( $menu_id );

	if ( ! $items ) {
		return;
	}

	$about = get_page_by_path( 'about' );

	if ( ! $about ) {
		return;
	}

	$about_url = untrailingslashit( get_permalink( $about ) );
	$parent    = 0;

	foreach ( $items as $item ) {
		if ( 0 === (int) $item->menu_item_parent && untrailingslashit( $item->url ) === $about_url ) {
			$parent = (int) $item->ID;
			break;
		}
	}

	if ( ! $parent ) {
		return;
	}

	$existing = array();

	foreach ( $items as $item ) {
		$existing[] = untrailingslashit( $item->url );
	}

	foreach ( invergis_about_subpages() as $slug => $page ) {
		$url = invergis_about_subpage_url( $slug );

		if ( ! $url || in_array( untrailingslashit( $url ), $existing, true ) ) {
			continue;
		}

		invergis_add_menu_item( $menu_id, $page['title'], $url, $parent );
	}

	invergis_order_about_menu_children( $menu_id, $parent );
}

/**
 * Put the Who We Are children in reading order.
 *
 * New items are appended, which would leave Careers sitting above the two
 * pages it should follow. Known items are ordered deliberately; anything else
 * the client has added keeps its relative position, after them.
 *
 * `menu_order` runs across the whole menu rather than within a branch, so
 * renumbering one branch in place would interleave it with the top-level
 * items. The whole menu is renumbered instead, depth-first — which is exactly
 * what WordPress writes when the menu is saved from the admin screen, so on a
 * menu that already reads correctly this changes nothing.
 *
 * @param int $menu_id Menu ID.
 * @param int $parent  Menu item ID of the Who We Are entry.
 */
function invergis_order_about_menu_children( $menu_id, $parent ) {
	$items = wp_get_nav_menu_items( $menu_id );

	if ( ! $items ) {
		return;
	}

	// Children by parent, each list already in the menu's current order.
	$children = array();

	foreach ( $items as $item ) {
		$children[ (int) $item->menu_item_parent ][] = $item;
	}

	if ( ! empty( $children[ (int) $parent ] ) ) {
		$children[ (int) $parent ] = invergis_sort_menu_items_by_url(
			$children[ (int) $parent ],
			invergis_about_menu_order()
		);
	}

	$order = 0;

	/**
	 * Walk the tree, numbering each item before its own children.
	 *
	 * @param int $parent_id Parent menu item ID.
	 */
	$walk = static function ( $parent_id ) use ( &$walk, &$children, &$order ) {
		if ( empty( $children[ $parent_id ] ) ) {
			return;
		}

		foreach ( $children[ $parent_id ] as $item ) {
			++$order;

			if ( (int) $item->menu_order !== $order ) {
				wp_update_post(
					array(
						'ID'         => $item->ID,
						'menu_order' => $order,
					)
				);
			}

			$walk( (int) $item->ID );
		}
	};

	$walk( 0 );
}

/**
 * The order the Who We Are children should read in, as URLs.
 *
 * @return string[]
 */
function invergis_about_menu_order() {
	$urls = array();

	$about = get_page_by_path( 'about' );

	if ( $about ) {
		$urls[] = untrailingslashit( get_permalink( $about ) );
	}

	foreach ( array_keys( invergis_about_subpages() ) as $slug ) {
		$url = invergis_about_subpage_url( $slug );

		if ( $url ) {
			$urls[] = untrailingslashit( $url );
		}
	}

	$careers = get_page_by_path( 'careers' );

	if ( $careers ) {
		$urls[] = untrailingslashit( get_permalink( $careers ) );
	}

	return $urls;
}

/**
 * Sort menu items into a given order of URLs.
 *
 * Items whose URL is not listed keep their relative order and follow the ones
 * that are, so an item the client added is never dropped or shuffled among
 * the theme's own.
 *
 * @param WP_Post[] $items Menu items.
 * @param string[]  $urls  Wanted order, as untrailingslashit'd URLs.
 * @return WP_Post[]
 */
function invergis_sort_menu_items_by_url( $items, $urls ) {
	$sorted = array();

	foreach ( $urls as $url ) {
		foreach ( $items as $index => $item ) {
			if ( untrailingslashit( $item->url ) === $url ) {
				$sorted[] = $item;
				unset( $items[ $index ] );
				break;
			}
		}
	}

	foreach ( $items as $item ) {
		$sorted[] = $item;
	}

	return $sorted;
}

/**
 * Move WordPress's stock widgets out of this theme's widget areas.
 *
 * Switching themes runs wp_map_sidebars_widgets(), which moves whatever the
 * previous theme had into whichever of the new theme's areas looks closest —
 * so a stock install arrives with Archives, Categories and Meta sitting in a
 * footer that is already fully designed.
 *
 * Only the six widgets WordPress itself installs by default are moved, in both
 * their legacy and block forms: a widget the client added stays where it is.
 * They go to Inactive Widgets rather than being deleted, so nothing is lost —
 * they are in Appearance → Widgets if any of them was actually wanted.
 *
 * Runs once and records that it has, so a widget deliberately placed later is
 * never swept up on a subsequent run.
 */
function invergis_clear_mapped_default_widgets() {
	if ( get_option( 'invergis_widgets_cleared' ) ) {
		return;
	}

	update_option( 'invergis_widgets_cleared', INVERGIS_VERSION );

	$defaults = array( 'search', 'recent-posts', 'recent-comments', 'archives', 'categories', 'meta' );
	$blocks   = array( 'wp:search', 'wp:latest-posts', 'wp:latest-comments', 'wp:archives', 'wp:categories' );

	$sidebars = get_option( 'sidebars_widgets' );

	if ( ! is_array( $sidebars ) ) {
		return;
	}

	$block_widgets = get_option( 'widget_block', array() );
	$inactive      = isset( $sidebars['wp_inactive_widgets'] ) ? (array) $sidebars['wp_inactive_widgets'] : array();
	$moved         = 0;

	foreach ( array( 'footer-extra', 'insights-sidebar' ) as $sidebar_id ) {
		if ( empty( $sidebars[ $sidebar_id ] ) || ! is_array( $sidebars[ $sidebar_id ] ) ) {
			continue;
		}

		$keep = array();

		foreach ( $sidebars[ $sidebar_id ] as $widget_id ) {
			// Widget ids are "<base>-<number>"; the base is what identifies the type.
			$base      = preg_replace( '/-\d+$/', '', (string) $widget_id );
			$is_stock  = in_array( $base, $defaults, true );

			if ( ! $is_stock && 'block' === $base ) {
				$number  = (int) preg_replace( '/^.*-/', '', (string) $widget_id );
				$content = isset( $block_widgets[ $number ]['content'] ) ? $block_widgets[ $number ]['content'] : '';

				foreach ( $blocks as $block ) {
					if ( false !== strpos( $content, '<!-- ' . $block ) ) {
						$is_stock = true;
						break;
					}
				}
			}

			if ( $is_stock ) {
				$inactive[] = $widget_id;
				++$moved;
			} else {
				$keep[] = $widget_id;
			}
		}

		$sidebars[ $sidebar_id ] = $keep;
	}

	if ( ! $moved ) {
		return;
	}

	$sidebars['wp_inactive_widgets'] = array_values( array_unique( $inactive ) );

	update_option( 'sidebars_widgets', $sidebars );
}

/**
 * Take industries the theme no longer ships off the site.
 *
 * They are moved to draft rather than trashed or deleted: that removes them
 * from every grid, menu and archive — all of which query published posts —
 * while leaving the content intact and one click from being restored under
 * Industries in wp-admin.
 *
 * It runs once and records that it has, so an editor who deliberately
 * publishes one of them again keeps it.
 *
 * @param string[] $slugs Industry slugs to retire.
 */
function invergis_retire_industries( $slugs ) {
	if ( get_option( 'invergis_retired_industries' ) ) {
		return;
	}

	foreach ( $slugs as $slug ) {
		$post = get_page_by_path( $slug, OBJECT, 'industry' );

		if ( $post && 'publish' === $post->post_status ) {
			wp_update_post(
				array(
					'ID'          => $post->ID,
					'post_status' => 'draft',
				)
			);
		}
	}

	update_option( 'invergis_retired_industries', INVERGIS_VERSION );
}

/**
 * Write the bundled contrast rows onto services that have none stored.
 *
 * Only where the field is absent: a service an editor has already written rows
 * for, or deliberately emptied, is left exactly as it is.
 */
function invergis_backfill_contrast_meta() {
	foreach ( invergis_default_services() as $slug => $defaults ) {
		if ( empty( $defaults['contrast'] ) ) {
			continue;
		}

		$post = get_page_by_path( $slug, OBJECT, 'service' );

		if ( ! $post || metadata_exists( 'post', $post->ID, '_invergis_contrast' ) ) {
			continue;
		}

		$lines = array();
		foreach ( $defaults['contrast'] as $pair ) {
			$lines[] = $pair['title'] . ' | ' . $pair['text'];
		}

		update_post_meta( $post->ID, '_invergis_contrast', implode( "\n", $lines ) );
	}
}

/**
 * Rewrite links frozen in a plain-permalink form back to their pretty URLs.
 *
 * An install seeded before the importer switched permalinks on captured every
 * link it stored as `?post_type=…`, `?page_id=…` or `?p=…`. Those still resolve,
 * but they are not the URLs the site should be publishing, and search engines
 * would index them. Both the seeded menus and the stored CTAs are repaired.
 */
function invergis_repair_plain_permalink_urls() {
	if ( ! get_option( 'permalink_structure' ) ) {
		return;
	}

	// Archives: map each plain form to the pretty one it should now be.
	$map = array();

	foreach ( array( 'service', 'industry', 'insight', 'case_study', 'job', 'whitepaper' ) as $post_type ) {
		$ugly   = home_url( '?post_type=' . $post_type );
		$pretty = (string) get_post_type_archive_link( $post_type );

		if ( $pretty && $pretty !== $ugly ) {
			$map[ $ugly ] = $pretty;
		}
	}

	/**
	 * Resolve one stored URL, or return an empty string when it is already fine.
	 *
	 * @param string $url Stored URL.
	 * @return string
	 */
	$resolve = static function ( $url ) use ( $map ) {
		$url = (string) $url;

		if ( ! $url || false === strpos( $url, '?' ) ) {
			return '';
		}

		if ( isset( $map[ $url ] ) ) {
			return $map[ $url ];
		}

		// Singles: ?page_id=N and ?p=N (optionally with a post type).
		$query = wp_parse_url( $url, PHP_URL_QUERY );
		parse_str( (string) $query, $args );

		$id = 0;
		if ( ! empty( $args['page_id'] ) ) {
			$id = absint( $args['page_id'] );
		} elseif ( ! empty( $args['p'] ) ) {
			$id = absint( $args['p'] );
		}

		if ( ! $id ) {
			return '';
		}

		$pretty = get_permalink( $id );

		return ( $pretty && $pretty !== $url ) ? $pretty : '';
	};

	foreach ( array( 'invergis_services_url', 'invergis_cta_url', 'invergis_mega_promo_cta_url' ) as $mod ) {
		$pretty = $resolve( get_theme_mod( $mod, '' ) );

		if ( $pretty ) {
			set_theme_mod( $mod, $pretty );
		}
	}

	// The Services CTA now resolves live, so an archive value stored for it is
	// dropped rather than rewritten.
	$stored = (string) get_theme_mod( 'invergis_services_url', '' );

	if ( $stored && $stored === (string) get_post_type_archive_link( 'service' ) ) {
		remove_theme_mod( 'invergis_services_url' );
	}

	$items = get_posts(
		array(
			'post_type'      => 'nav_menu_item',
			'post_status'    => 'any',
			'posts_per_page' => -1,
			'fields'         => 'ids',
		)
	);

	foreach ( $items as $item_id ) {
		$pretty = $resolve( get_post_meta( $item_id, '_menu_item_url', true ) );

		if ( $pretty ) {
			update_post_meta( $item_id, '_menu_item_url', $pretty );
		}
	}
}

/**
 * Run the import on first activation.
 */
function invergis_maybe_seed() {
	if ( get_option( 'invergis_seeded' ) ) {
		return;
	}

	invergis_seed_content();
	update_option( 'invergis_seeded', INVERGIS_VERSION );
	invergis_run_migrations();
}
add_action( 'after_switch_theme', 'invergis_maybe_seed', 20 );

/**
 * Import services, industries, pages, sample insights and menus.
 *
 * @return array<string,int> Counts of what was created.
 */
function invergis_seed_content() {
	$created = array(
		'services'   => 0,
		'industries' => 0,
		'pages'      => 0,
		'insights'   => 0,
		'jobs'       => 0,
		'menus'      => 0,
	);

	invergis_register_post_types();
	invergis_register_taxonomies();

	// Pretty permalinks first, and the rules rebuilt from them: everything
	// below captures permalinks as it goes, and on a plain-permalink install
	// those would otherwise be frozen in their ?post_type= form for good.
	if ( ! get_option( 'permalink_structure' ) ) {
		update_option( 'permalink_structure', '/%postname%/' );
	}

	flush_rewrite_rules();

	$created['services']     = invergis_seed_records( 'service', invergis_default_services() );
	$created['industries']   = invergis_seed_records( 'industry', invergis_default_industries() );
	$created['pages']        = invergis_seed_pages();
	$created['insights']     = invergis_seed_insights();
	$created['case_studies'] = invergis_seed_case_studies();
	$created['jobs']         = invergis_seed_jobs();
	$created['menus']        = invergis_seed_menus();

	invergis_seed_options();

	flush_rewrite_rules();

	return $created;
}

/**
 * Create posts for a set of bundled records.
 *
 * @param string $post_type Post type name.
 * @param array  $records   Bundled records keyed by slug.
 * @return int Number created.
 */
function invergis_seed_records( $post_type, $records ) {
	$count = 0;
	$order = 0;

	foreach ( $records as $slug => $record ) {
		++$order;

		if ( get_page_by_path( $slug, OBJECT, $post_type ) ) {
			continue;
		}

		$content = '';
		if ( ! empty( $record['overview'] ) ) {
			$content = "<!-- wp:paragraph -->\n<p>" . esc_html( $record['overview'] ) . "</p>\n<!-- /wp:paragraph -->";
		}

		$post_id = wp_insert_post(
			array(
				'post_type'    => $post_type,
				'post_status'  => 'publish',
				'post_title'   => $record['title'],
				'post_name'    => $slug,
				'post_excerpt' => isset( $record['excerpt'] ) ? $record['excerpt'] : '',
				'post_content' => $content,
				'menu_order'   => $order,
			),
			true
		);

		if ( is_wp_error( $post_id ) ) {
			continue;
		}

		$meta = array(
			'_invergis_menu_title'   => isset( $record['menu_title'] ) ? $record['menu_title'] : '',
			'_invergis_icon'         => isset( $record['icon'] ) ? $record['icon'] : '',
			'_invergis_tagline'      => isset( $record['tagline'] ) ? $record['tagline'] : '',
			'_invergis_overview'     => isset( $record['overview'] ) ? $record['overview'] : '',
			'_invergis_capabilities' => isset( $record['capabilities'] ) ? implode( "\n", $record['capabilities'] ) : '',
			'_invergis_tech'         => isset( $record['tech'] ) ? implode( "\n", $record['tech'] ) : '',
			'_invergis_challenges'   => isset( $record['challenges'] ) ? implode( "\n", $record['challenges'] ) : '',
			'_invergis_use_cases'    => isset( $record['use_cases'] ) ? implode( "\n", $record['use_cases'] ) : '',
			'_invergis_featured'     => ! empty( $record['featured'] ) ? '1' : '',
		);

		foreach ( array( 'benefits', 'solutions', 'contrast' ) as $key ) {
			if ( empty( $record[ $key ] ) ) {
				continue;
			}

			$lines = array();
			foreach ( $record[ $key ] as $pair ) {
				$lines[] = $pair['title'] . ' | ' . $pair['text'];
			}

			$meta[ '_invergis_' . $key ] = implode( "\n", $lines );
		}

		foreach ( $meta as $meta_key => $meta_value ) {
			if ( '' !== $meta_value ) {
				update_post_meta( $post_id, $meta_key, $meta_value );
			}
		}

		++$count;
	}

	return $count;
}

/**
 * The pages that sit under Who We Are.
 *
 * Shared by the importer and the migration that adds them to a site seeded
 * before they existed, so both create the same pages with the same templates.
 *
 * @return array<string,array<string,string>>
 */
function invergis_about_subpages() {
	return array(
		'our-approach' => array(
			'title'    => __( 'Our Approach', 'invergis' ),
			'excerpt'  => __( 'Five phases, run in this order on every engagement — and what you are left holding at the end of each one.', 'invergis' ),
			'template' => 'page-templates/template-approach.php',
			'parent'   => 'about',
			'content'  => '',
		),
		'work-culture' => array(
			'title'    => __( 'Work Culture', 'invergis' ),
			'excerpt'  => __( 'How the team actually operates — what we hold each other to, and what that means for the work you would be doing here.', 'invergis' ),
			'template' => 'page-templates/template-culture.php',
			'parent'   => 'about',
			'content'  => '',
		),
	);
}

/**
 * Create the site's pages and assign the front page.
 *
 * @return int Number created.
 */
function invergis_seed_pages() {
	$pages = array(
		'home' => array(
			'title'    => __( 'Home', 'invergis' ),
			'content'  => '',
		),
		'about' => array(
			'title'    => __( 'About Us', 'invergis' ),
			'excerpt'  => __( 'A technology consulting and digital solutions company built around delivery, not slideware.', 'invergis' ),
			'template' => 'page-templates/template-about.php',
			// The template carries the narrative; the body is left for whatever
			// the client wants to add, and renders inside the About Us section.
			'content'  => '',
		),
		'contact' => array(
			'title'     => __( 'Contact Us', 'invergis' ),
			'excerpt'   => __( 'Have a technology challenge, transformation initiative, or project in mind? Our team is ready to help.', 'invergis' ),
			'template'  => 'page-templates/template-contact.php',
			'content'   => '',
		),
		'careers' => array(
			'title'    => __( 'Careers', 'invergis' ),
			'excerpt'  => __( 'We hire engineers, architects and consultants who want their work in production.', 'invergis' ),
			'template' => 'page-templates/template-careers.php',
			'content'  => '',
		),
		'privacy-policy' => array(
			'title'   => __( 'Privacy Policy', 'invergis' ),
			'content' => invergis_seed_placeholder_legal( __( 'Privacy Policy', 'invergis' ) ),
		),
		'terms-of-use' => array(
			'title'   => __( 'Terms of Use', 'invergis' ),
			'content' => invergis_seed_placeholder_legal( __( 'Terms of Use', 'invergis' ) ),
		),
		'cookie-policy' => array(
			'title'   => __( 'Cookie Policy', 'invergis' ),
			'content' => invergis_seed_placeholder_legal( __( 'Cookie Policy', 'invergis' ) ),
		),
	);

	// Appended, so About exists by the time its children look for their parent.
	$pages = array_merge( $pages, invergis_about_subpages() );

	$count = 0;

	foreach ( $pages as $slug => $page ) {
		$parent_id = 0;

		if ( ! empty( $page['parent'] ) ) {
			$parent = get_page_by_path( $page['parent'] );

			// A child with no parent would land at the site root under a path
			// nothing links to. Skip it rather than create it in the wrong place.
			if ( ! $parent ) {
				continue;
			}

			$parent_id = $parent->ID;
		}

		$existing = get_page_by_path( $parent_id ? $page['parent'] . '/' . $slug : $slug );

		if ( $existing ) {
			// WordPress ships its own Privacy Policy page as a draft holding
			// this exact slug, so the importer finds it, skips creating one and
			// the menu ends up linking to a page visitors cannot see. Publish
			// whatever holds the slug instead, keeping any content it already
			// has — only an empty one gets the bundled placeholder.
			if ( 'publish' !== $existing->post_status ) {
				wp_update_post(
					array(
						'ID'           => $existing->ID,
						'post_status'  => 'publish',
						'post_content' => trim( $existing->post_content ) ? $existing->post_content : $page['content'],
					)
				);
			}

			continue;
		}

		$post_id = wp_insert_post(
			array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_title'   => $page['title'],
				'post_name'    => $slug,
				'post_parent'  => $parent_id,
				'post_excerpt' => isset( $page['excerpt'] ) ? $page['excerpt'] : '',
				'post_content' => $page['content'],
			),
			true
		);

		if ( is_wp_error( $post_id ) ) {
			continue;
		}

		if ( ! empty( $page['template'] ) ) {
			update_post_meta( $post_id, '_wp_page_template', $page['template'] );
		}

		++$count;
	}

	$home = get_page_by_path( 'home' );

	if ( $home && 'page' !== get_option( 'show_on_front' ) ) {
		update_option( 'show_on_front', 'page' );
		update_option( 'page_on_front', $home->ID );
	}

	$privacy = get_page_by_path( 'privacy-policy' );
	if ( $privacy && ! (int) get_option( 'wp_page_for_privacy_policy' ) ) {
		update_option( 'wp_page_for_privacy_policy', $privacy->ID );
	}

	return $count;
}

/**
 * Block content for the About page.
 *
 * @return string
 */
function invergis_legacy_about_content() {
	$paragraphs = array(
		__( 'We are a technology consulting and digital solutions company helping organizations modernize their businesses, optimize operations, and create meaningful digital experiences. Our expertise spans artificial intelligence, cloud, data, digital engineering, enterprise applications, managed IT services, and technology consulting.', 'invergis' ),
		__( 'We work the way durable technology gets built: understand the economics before the architecture, ship in slices that prove value, and stay accountable after go-live — when the benefit is actually realized rather than forecast.', 'invergis' ),
	);

	$blocks = '';
	foreach ( $paragraphs as $paragraph ) {
		$blocks .= "<!-- wp:paragraph -->\n<p>" . esc_html( $paragraph ) . "</p>\n<!-- /wp:paragraph -->\n\n";
	}

	$blocks .= "<!-- wp:heading -->\n<h2>" . esc_html__( 'How we work', 'invergis' ) . "</h2>\n<!-- /wp:heading -->\n\n";
	$blocks .= "<!-- wp:list -->\n<ul>";

	foreach ( invergis_default_approach() as $step ) {
		$blocks .= "\n<!-- wp:list-item -->\n<li><strong>" . esc_html( $step['title'] ) . '</strong> — ' . esc_html( $step['text'] ) . "</li>\n<!-- /wp:list-item -->";
	}

	$blocks .= "\n</ul>\n<!-- /wp:list -->";

	return $blocks;
}

/**
 * Placeholder body for a legal page, clearly marked for replacement.
 *
 * @param string $title Page title.
 * @return string
 */
function invergis_seed_placeholder_legal( $title ) {
	return "<!-- wp:paragraph -->\n<p>" . sprintf(
		/* translators: %s: legal page title. */
		esc_html__( 'This %s is a placeholder created during theme setup. Replace it with your organization’s reviewed legal text before launch.', 'invergis' ),
		esc_html( $title )
	) . "</p>\n<!-- /wp:paragraph -->";
}

/**
 * Create the insight categories and a small set of starter articles.
 *
 * @return int Number created.
 */
function invergis_seed_insights() {
	$categories = array(
		'ai'                     => __( 'AI', 'invergis' ),
		'cloud'                  => __( 'Cloud', 'invergis' ),
		'data'                   => __( 'Data', 'invergis' ),
		'digital-transformation' => __( 'Digital Transformation', 'invergis' ),
		'enterprise-technology'  => __( 'Enterprise Technology', 'invergis' ),
		'industry-insights'      => __( 'Industry Insights', 'invergis' ),
	);

	foreach ( $categories as $slug => $name ) {
		if ( ! term_exists( $slug, 'insight_category' ) ) {
			wp_insert_term( $name, 'insight_category', array( 'slug' => $slug ) );
		}
	}

	$insights = array(
		array(
			'title'    => __( 'How Generative AI Is Transforming Enterprise Business', 'invergis' ),
			'slug'     => 'how-generative-ai-is-transforming-enterprise-business',
			'category' => 'ai',
			'excerpt'  => __( 'The gap between an impressive demo and a system the enterprise depends on is evaluation, integration and governance. Here is what closing it actually takes.', 'invergis' ),
			'body'     => array(
				__( 'Most enterprises are past the question of whether generative AI is useful and into the harder one: which processes justify the operating cost, and what has to be true before the output can be trusted without a human checking every line.', 'invergis' ),
				__( 'The organizations getting value are the ones treating AI as a systems problem. They ground models in their own data through retrieval, instrument accuracy with an evaluation harness rather than anecdote, and design the human review gate deliberately — tightening it where the cost of error is high and removing it where measurement shows it is not earning its delay.', 'invergis' ),
				__( 'The architectural decision that matters most is the one people skip: abstracting the model behind an interface. Model capability and pricing are moving faster than any procurement cycle. Teams that wired one vendor directly into their business logic are now paying for that shortcut twice.', 'invergis' ),
			),
		),
		array(
			'title'    => __( 'Cloud Cost Is an Architecture Problem, Not a Billing One', 'invergis' ),
			'slug'     => 'cloud-cost-is-an-architecture-problem',
			'category' => 'cloud',
			'excerpt'  => __( 'Rightsizing buys a quarter of relief. The durable savings come from the design decisions underneath the invoice.', 'invergis' ),
			'body'     => array(
				__( 'Every cloud cost programme starts the same way: a dashboard, a list of oversized instances, and a satisfying one-off reduction. Six months later spend is back where it was, because nothing about how the workload consumes resources changed.', 'invergis' ),
				__( 'Durable cost control comes from architecture. Storage tiering matched to real access patterns, data transfer designed rather than incidental, elasticity that actually scales to zero, and enough tagging discipline that a team can see the cost of its own decisions in time to make a different one.', 'invergis' ),
			),
		),
		array(
			'title'    => __( 'Legacy Modernization Without the Big-Bang Cutover', 'invergis' ),
			'slug'     => 'legacy-modernization-without-the-big-bang-cutover',
			'category' => 'digital-transformation',
			'excerpt'  => __( 'The pattern that lets a core platform be replaced while it stays in production, one capability at a time.', 'invergis' ),
			'body'     => array(
				__( 'The all-at-once replacement is still the most expensive way to modernize a core system, and the most likely to be cancelled at 70 percent complete with nothing in production to show for the spend.', 'invergis' ),
				__( 'The alternative is unglamorous and reliable: put a stable interface in front of the legacy system, move one capability at a time behind it, and route traffic gradually. Each slice is independently valuable and independently reversible. The legacy platform shrinks until switching it off is an operational task rather than an event with a war room.', 'invergis' ),
			),
		),
	);

	$count = 0;

	foreach ( $insights as $insight ) {
		if ( get_page_by_path( $insight['slug'], OBJECT, 'insight' ) ) {
			continue;
		}

		$content = '';
		foreach ( $insight['body'] as $paragraph ) {
			$content .= "<!-- wp:paragraph -->\n<p>" . esc_html( $paragraph ) . "</p>\n<!-- /wp:paragraph -->\n\n";
		}

		$post_id = wp_insert_post(
			array(
				'post_type'    => 'insight',
				'post_status'  => 'publish',
				'post_title'   => $insight['title'],
				'post_name'    => $insight['slug'],
				'post_excerpt' => $insight['excerpt'],
				'post_content' => $content,
			),
			true
		);

		if ( is_wp_error( $post_id ) ) {
			continue;
		}

		wp_set_object_terms( $post_id, $insight['category'], 'insight_category' );
		++$count;
	}

	return $count;
}

/**
 * Create a set of sample case studies, as drafts.
 *
 * Drafts on purpose: a case study describes work done for a client, and
 * publishing invented work would misrepresent the company. These are written
 * to show the page's structure and to be rewritten — the client is described
 * by type rather than named, and the body carries a line saying what it is.
 *
 * Idempotent by slug: a case study that already exists is left exactly as it
 * is, published or not.
 *
 * @return int Number created.
 */
function invergis_seed_case_studies() {
	$note = "<!-- wp:paragraph -->\n<p>" . esc_html__( 'This is a sample case study created during theme setup, kept as a draft. Replace it with a real engagement — and the client’s permission to describe it — before publishing.', 'invergis' ) . "</p>\n<!-- /wp:paragraph -->";

	$studies = array(
		array(
			'title'   => __( 'Cutting a four-day settlement run to forty minutes', 'invergis' ),
			'slug'    => 'settlement-run-modernization',
			'excerpt' => __( 'A tier-two clearing house replaced the batch at the centre of its operation without a single day of downtime.', 'invergis' ),
			'meta'    => array(
				'_invergis_cs_region'         => __( 'North America', 'invergis' ),
				'_invergis_cs_sector'         => __( 'Financial Services', 'invergis' ),
				'_invergis_cs_summary'        => __( 'We put a stable interface in front of the settlement engine, moved one instrument class at a time behind it, and ran both paths in parallel until the figures matched for thirty consecutive days. The legacy job was switched off on an ordinary Tuesday afternoon, with no war room and no downtime.', 'invergis' ),
				'_invergis_cs_challenge'      => implode(
					"\n",
					array(
						__( 'What business challenges was the client facing? | Settlement ran overnight across four days. Any break meant a manual reconciliation that pulled eleven people off their own work, and the window for correcting an error closed before anyone had seen it.', 'invergis' ),
						__( 'What technical challenges was the client facing? | The batch was a single job with no restart point, writing into a schema three other systems read directly. Nobody could change one without taking down the others.', 'invergis' ),
					)
				),
				'_invergis_cs_transformation' => implode(
					"\n",
					array(
						__( 'What solution or service did we provide? | Application modernization and data engineering, delivered by one team accountable for both the new service and the migration off the old one.', 'invergis' ),
						__( 'What did we deliver, and what can the client now do? | An event-driven settlement service, a reconciliation ledger the business can query itself, and a cutover plan that was reversible at every step.', 'invergis' ),
						__( 'What was unique about what we delivered? | Both paths ran in parallel for a full quarter. The old system was not switched off on a date; it was switched off once it had been proved redundant.', 'invergis' ),
						__( 'What can the company now do that it could not before? | Close the books intraday, and price a new instrument class without a release.', 'invergis' ),
					)
				),
				'_invergis_cs_impact'         => implode(
					"\n",
					array(
						__( 'Four days to forty minutes | The settlement run now finishes before the market opens.', 'invergis' ),
						__( 'Eleven people returned to their own work | Manual reconciliation went from a standing rota to an exception.', 'invergis' ),
						__( 'Zero downtime at cutover | No maintenance window, and no customer-facing interruption.', 'invergis' ),
					)
				),
			),
		),
		array(
			'title'   => __( 'Giving a hospital network one view of its own capacity', 'invergis' ),
			'slug'    => 'hospital-capacity-data-platform',
			'excerpt' => __( 'Eleven sites, four patient systems and no shared answer to how many beds were free. We built the one that holds.', 'invergis' ),
			'meta'    => array(
				'_invergis_cs_region'         => __( 'United States', 'invergis' ),
				'_invergis_cs_sector'         => __( 'Healthcare', 'invergis' ),
				'_invergis_cs_summary'        => __( 'We built a governed data platform that reconciles admissions, discharges and theatre scheduling across every site into one model, with the definitions agreed by the clinical leads rather than inferred by the engineers. Lineage runs back to the source record, so a figure can always be challenged and checked. Capacity is now a number the network acts on, not one it argues about.', 'invergis' ),
				'_invergis_cs_challenge'      => implode(
					"\n",
					array(
						__( 'What business challenges was the client facing? | Each site reported capacity on its own definition, so the network could not move a patient or a consultant with any confidence about where there was room.', 'invergis' ),
						__( 'What technical challenges was the client facing? | Four patient administration systems, two of them unsupported, and a nightly export that silently dropped records whenever a site changed a form.', 'invergis' ),
					)
				),
				'_invergis_cs_transformation' => implode(
					"\n",
					array(
						__( 'What solution or service did we provide? | Data strategy, data engineering and governance, run alongside the clinical leads rather than presented to them.', 'invergis' ),
						__( 'What did we deliver, and what can the client now do? | A platform with one agreed definition of occupancy, lineage back to the source record, and alerting that catches a broken feed the same morning rather than at month end.', 'invergis' ),
						__( 'What was unique about what we delivered? | The definitions were signed off by the people who would be held to them, which is why they are still in use.', 'invergis' ),
					)
				),
				'_invergis_cs_impact'         => implode(
					"\n",
					array(
						__( 'One definition across eleven sites | Capacity is reported the same way everywhere, for the first time.', 'invergis' ),
						__( 'Feed failures caught in hours, not weeks | Broken exports surface the same morning.', 'invergis' ),
						__( 'Nine days of analyst time a month returned | Reconciliation by hand stopped being part of the job.', 'invergis' ),
					)
				),
			),
		),
		array(
			'title'   => __( 'Taking a manufacturer’s quote process from nine days to one', 'invergis' ),
			'slug'    => 'manufacturer-quote-automation',
			'excerpt' => __( 'An industrial manufacturer was losing orders to the wait, not the price. The bottleneck was eleven handoffs, not the work.', 'invergis' ),
			'meta'    => array(
				'_invergis_cs_region'         => __( 'Europe', 'invergis' ),
				'_invergis_cs_sector'         => __( 'Manufacturing', 'invergis' ),
				'_invergis_cs_summary'        => __( 'We mapped the quote process end to end and found that two thirds of the elapsed time was not work at all, but work sitting in somebody’s inbox waiting to be picked up. So we automated the handoffs rather than the judgement. Engineers still price the difficult quotes; they no longer retype the straightforward ones, and the customer can see where a quote has got to.', 'invergis' ),
				'_invergis_cs_challenge'      => implode(
					"\n",
					array(
						__( 'What business challenges was the client facing? | Quotes took nine working days. Customers who wanted an answer in two were going elsewhere, and the sales team could not say where a quote had got to.', 'invergis' ),
						__( 'What technical challenges was the client facing? | Pricing rules lived in a spreadsheet one person maintained, and the configurator could not read them without a manual export.', 'invergis' ),
					)
				),
				'_invergis_cs_transformation' => implode(
					"\n",
					array(
						__( 'What solution or service did we provide? | Process automation and an integration layer between the configurator, the pricing rules and the ERP.', 'invergis' ),
						__( 'What did we deliver, and what can the client now do? | A quote that assembles itself from the configurator, routes only the exceptions to an engineer, and tells the customer where it is.', 'invergis' ),
						__( 'What was unique about what we delivered? | We automated the waiting, not the deciding. The pricing judgement stayed with the people who are accountable for it.', 'invergis' ),
					)
				),
				'_invergis_cs_impact'         => implode(
					"\n",
					array(
						__( 'Nine days to one | Standard quotes are returned the next working day.', 'invergis' ),
						__( 'Two thirds of quotes never touch an engineer | Exceptions are routed; the rest complete themselves.', 'invergis' ),
						__( 'Win rate up on quotes under £50k | The orders that were lost to the wait are being won.', 'invergis' ),
					)
				),
			),
		),
	);

	$count = 0;

	foreach ( $studies as $study ) {
		if ( get_page_by_path( $study['slug'], OBJECT, 'case_study' ) ) {
			continue;
		}

		$post_id = wp_insert_post(
			array(
				'post_type'    => 'case_study',
				// Draft, deliberately. See the note above.
				'post_status'  => 'draft',
				'post_title'   => $study['title'],
				'post_name'    => $study['slug'],
				'post_excerpt' => $study['excerpt'],
				'post_content' => $note,
				'meta_input'   => $study['meta'],
			),
			true
		);

		if ( is_wp_error( $post_id ) ) {
			continue;
		}

		++$count;
	}

	return $count;
}

/**
 * Create a couple of representative job postings.
 *
 * @return int Number created.
 */
function invergis_seed_jobs() {
	$jobs = array(
		array(
			'title'      => __( 'Senior Cloud Architect', 'invergis' ),
			'slug'       => 'senior-cloud-architect',
			'department' => __( 'Cloud & Infrastructure', 'invergis' ),
			'excerpt'    => __( 'Design and land governed cloud platforms for enterprise clients across AWS, Azure and Google Cloud.', 'invergis' ),
			'meta'       => array(
				'_invergis_job_location'         => __( 'Remote — United States', 'invergis' ),
				'_invergis_job_type'             => 'Full-time',
				'_invergis_job_experience'       => __( '8+ years', 'invergis' ),
				'_invergis_job_skills'           => "AWS\nAzure\nTerraform\nKubernetes\nLanding Zones\nFinOps",
				'_invergis_job_responsibilities' => __( "Own the target architecture for client cloud platforms\nLead migration and modernization design across workloads\nSet guardrails, identity and network patterns as code\nMentor engineers and review designs across engagements", 'invergis' ),
				'_invergis_job_requirements'     => __( "Deep hands-on experience with at least two major cloud providers\nProduction experience with infrastructure as code\nA track record of migrations delivered without extended downtime\nThe ability to explain architectural trade-offs to executives", 'invergis' ),
				'_invergis_job_benefits'         => __( "Comprehensive medical, dental and vision cover\n401(k) with employer contribution\nCertification and training budget\nFlexible, remote-first working", 'invergis' ),
			),
		),
		array(
			'title'      => __( 'AI Engineer — Generative AI', 'invergis' ),
			'slug'       => 'ai-engineer-generative-ai',
			'department' => __( 'Artificial Intelligence', 'invergis' ),
			'excerpt'    => __( 'Build retrieval-grounded assistants and automation that hold up under enterprise evaluation and governance.', 'invergis' ),
			'meta'       => array(
				'_invergis_job_location'         => __( 'Hybrid — Dallas, TX', 'invergis' ),
				'_invergis_job_type'             => 'Full-time',
				'_invergis_job_experience'       => __( '4+ years', 'invergis' ),
				'_invergis_job_skills'           => "Python\nLLM Orchestration\nRAG\nVector Databases\nEvaluation\nMLOps",
				'_invergis_job_responsibilities' => __( "Design and ship retrieval-grounded AI features on client data\nBuild evaluation harnesses that make quality measurable\nIntegrate guardrails, audit trails and human review gates\nWork directly with client engineering teams through delivery", 'invergis' ),
				'_invergis_job_requirements'     => __( "Production experience with LLM applications, not just prototypes\nStrong Python and API design fundamentals\nA rigorous approach to measuring model output quality\nComfort working in regulated or security-sensitive environments", 'invergis' ),
				'_invergis_job_benefits'         => __( "Comprehensive medical, dental and vision cover\n401(k) with employer contribution\nConference and research budget\nHybrid working from our Dallas office", 'invergis' ),
			),
		),
	);

	$count = 0;

	foreach ( $jobs as $job ) {
		if ( get_page_by_path( $job['slug'], OBJECT, 'job' ) ) {
			continue;
		}

		$post_id = wp_insert_post(
			array(
				'post_type'    => 'job',
				'post_status'  => 'publish',
				'post_title'   => $job['title'],
				'post_name'    => $job['slug'],
				'post_excerpt' => $job['excerpt'],
				'post_content' => "<!-- wp:paragraph -->\n<p>" . esc_html( $job['excerpt'] ) . "</p>\n<!-- /wp:paragraph -->",
			),
			true
		);

		if ( is_wp_error( $post_id ) ) {
			continue;
		}

		foreach ( $job['meta'] as $key => $value ) {
			update_post_meta( $post_id, $key, $value );
		}

		wp_set_object_terms( $post_id, $job['department'], 'job_department' );
		++$count;
	}

	return $count;
}

/**
 * Build and assign the navigation menus.
 *
 * @return int Number of menus created.
 */
function invergis_seed_menus() {
	$locations = get_theme_mod( 'nav_menu_locations', array() );
	$locations = is_array( $locations ) ? $locations : array();
	$count     = 0;

	// Primary menu.
	if ( empty( $locations['primary'] ) || ! wp_get_nav_menu_object( $locations['primary'] ) ) {
		$menu_id = wp_create_nav_menu( __( 'Primary Navigation', 'invergis' ) );

		if ( ! is_wp_error( $menu_id ) ) {
			$about   = get_page_by_path( 'about' );
			$contact = get_page_by_path( 'contact' );
			$careers = get_page_by_path( 'careers' );

			invergis_add_menu_item( $menu_id, __( 'Home', 'invergis' ), home_url( '/' ) );

			$who = invergis_add_menu_item( $menu_id, __( 'Who We Are', 'invergis' ), $about ? get_permalink( $about ) : home_url( '/about/' ) );
			if ( $about ) {
				invergis_add_menu_item( $menu_id, __( 'About Us', 'invergis' ), get_permalink( $about ), $who );
			}
			foreach ( invergis_about_subpages() as $sub_slug => $sub ) {
				$sub_url = invergis_about_subpage_url( $sub_slug );
				if ( $sub_url ) {
					invergis_add_menu_item( $menu_id, $sub['title'], $sub_url, $who );
				}
			}
			if ( $careers ) {
				invergis_add_menu_item( $menu_id, __( 'Careers', 'invergis' ), get_permalink( $careers ), $who );
			}

			// The mega-menu class is what the walker looks for.
			invergis_add_menu_item( $menu_id, __( 'What We Do', 'invergis' ), invergis_services_url(), 0, array( 'mega-menu' ) );

			// Both panels are driven by their post type, so the menu carries the
			// trigger rather than a maintained list of children.
			invergis_add_menu_item(
				$menu_id,
				__( 'Industries', 'invergis' ),
				(string) get_post_type_archive_link( 'industry' ),
				0,
				array( 'mega-menu-industries' )
			);

			invergis_add_menu_item( $menu_id, __( 'Insights', 'invergis' ), (string) get_post_type_archive_link( 'insight' ) );
			invergis_add_menu_item( $menu_id, __( 'Contact Us', 'invergis' ), $contact ? get_permalink( $contact ) : home_url( '/contact/' ) );

			$locations['primary'] = $menu_id;
			++$count;
		}
	}

	// Legal menu.
	if ( empty( $locations['legal'] ) || ! wp_get_nav_menu_object( $locations['legal'] ) ) {
		$legal_id = wp_create_nav_menu( __( 'Legal', 'invergis' ) );

		if ( ! is_wp_error( $legal_id ) ) {
			foreach ( array( 'privacy-policy', 'terms-of-use', 'cookie-policy' ) as $slug ) {
				$page = get_page_by_path( $slug );
				if ( $page ) {
					invergis_add_menu_item( $legal_id, get_the_title( $page ), get_permalink( $page ) );
				}
			}

			$locations['legal'] = $legal_id;
			++$count;
		}
	}

	set_theme_mod( 'nav_menu_locations', $locations );

	return $count;
}

/**
 * Add one item to a navigation menu.
 *
 * @param int      $menu_id Menu ID.
 * @param string   $title   Item label.
 * @param string   $url     Item URL.
 * @param int      $parent  Parent item ID.
 * @param string[] $classes CSS classes.
 * @return int Menu item ID, or 0 on failure.
 */
function invergis_add_menu_item( $menu_id, $title, $url, $parent = 0, $classes = array() ) {
	if ( ! $url ) {
		return 0;
	}

	$item_id = wp_update_nav_menu_item(
		$menu_id,
		0,
		array(
			'menu-item-title'     => $title,
			'menu-item-url'       => $url,
			'menu-item-status'    => 'publish',
			'menu-item-type'      => 'custom',
			'menu-item-parent-id' => $parent,
			'menu-item-classes'   => implode( ' ', $classes ),
		)
	);

	return is_wp_error( $item_id ) ? 0 : (int) $item_id;
}

/**
 * Seed the Customizer defaults that depend on created content.
 */
function invergis_seed_options() {
	$contact = get_page_by_path( 'contact' );

	if ( $contact && ! get_theme_mod( 'invergis_cta_url' ) ) {
		set_theme_mod( 'invergis_cta_url', get_permalink( $contact ) );
	}

	// The Services CTA is deliberately left unset: invergis_services_url()
	// resolves the archive on every call, so it stays correct if the archive
	// slug or the permalink structure ever changes. Set it in the Customizer
	// only to point the CTA somewhere else.
}

/**
 * A setup screen for re-running the importer after activation.
 */
function invergis_setup_page() {
	add_theme_page(
		__( 'Theme Setup', 'invergis' ),
		__( 'Theme Setup', 'invergis' ),
		'edit_theme_options',
		'invergis-setup',
		'invergis_render_setup_page'
	);
}
add_action( 'admin_menu', 'invergis_setup_page' );

/**
 * Render the setup screen.
 */
function invergis_render_setup_page() {
	if ( ! current_user_can( 'edit_theme_options' ) ) {
		wp_die( esc_html__( 'You do not have permission to manage theme setup.', 'invergis' ) );
	}

	$result = null;

	// The homepage hand-over posts to this screen too.
	$invergis_homepage = invergis_handle_homepage_elementor_request();

	if ( isset( $_POST['invergis_seed_nonce'] ) ) {
		$nonce = sanitize_text_field( wp_unslash( $_POST['invergis_seed_nonce'] ) );

		if ( wp_verify_nonce( $nonce, 'invergis_seed' ) ) {
			$result = invergis_seed_content();
			update_option( 'invergis_seeded', INVERGIS_VERSION );
		} else {
			$result = false;
		}
	}
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Invergis Theme Setup', 'invergis' ); ?></h1>

		<?php if ( $invergis_homepage ) : ?>
			<div class="notice notice-<?php echo $invergis_homepage['error'] ? 'error' : 'success'; ?>">
				<p><?php echo esc_html( $invergis_homepage['message'] ); ?></p>
			</div>
		<?php endif; ?>

		<?php if ( false === $result ) : ?>
			<div class="notice notice-error"><p><?php esc_html_e( 'That request could not be verified. Please try again.', 'invergis' ); ?></p></div>
		<?php elseif ( is_array( $result ) ) : ?>
			<div class="notice notice-success">
				<p>
					<?php
					printf(
						/* translators: 1: services, 2: industries, 3: pages, 4: insights, 5: case studies, 6: jobs, 7: menus. */
						esc_html__( 'Import complete — %1$d services, %2$d industries, %3$d pages, %4$d insights, %5$d case studies (as drafts), %6$d jobs and %7$d menus created. Existing records were left untouched.', 'invergis' ),
						(int) $result['services'],
						(int) $result['industries'],
						(int) $result['pages'],
						(int) $result['insights'],
						(int) $result['case_studies'],
						(int) $result['jobs'],
						(int) $result['menus']
					);
					?>
				</p>
			</div>
		<?php endif; ?>

		<p>
			<?php esc_html_e( 'This imports the theme’s starter structure into the database so every part of it becomes editable: services, industries, the core pages, sample insights and jobs, and the primary and legal menus.', 'invergis' ); ?>
		</p>
		<p>
			<?php esc_html_e( 'It never overwrites content that already exists, so it is safe to run again after adding a new service or industry to the bundled defaults.', 'invergis' ); ?>
		</p>

		<form method="post">
			<?php wp_nonce_field( 'invergis_seed', 'invergis_seed_nonce' ); ?>
			<p>
				<button type="submit" class="button button-primary"><?php esc_html_e( 'Import starter content', 'invergis' ); ?></button>
			</p>
		</form>

		<h2><?php esc_html_e( 'Next steps', 'invergis' ); ?></h2>
		<ol>
			<li><?php esc_html_e( 'Appearance → Customize → Invergis Theme: set the company details, phone, email, address, social profiles and brand colour.', 'invergis' ); ?></li>
			<li><?php esc_html_e( 'Appearance → Customize → Site Identity: upload the logo and site icon (favicon).', 'invergis' ); ?></li>
			<li><?php esc_html_e( 'Appearance → Menus: adjust the primary navigation. Give a menu item the CSS class "mega-menu" to open the What We Do mega menu from it.', 'invergis' ); ?></li>
			<li><?php esc_html_e( 'Customize → Invergis Theme → Mega Menus: the Who We Are copy, and which insight the panel features.', 'invergis' ); ?></li>
			<li><?php esc_html_e( 'Customize → Invergis Theme → Contact Form: set the recipient address, and reCAPTCHA keys if you use them.', 'invergis' ); ?></li>
			<li><?php esc_html_e( 'The plugins listed below: install the ones you want. None of them is required.', 'invergis' ); ?></li>
		</ol>

		<?php invergis_render_plugins_panel(); ?>

		<?php invergis_render_elementor_panel(); ?>

		<?php invergis_render_homepage_elementor_panel(); ?>
	</div>
	<?php
}

/**
 * Create a page for every capability that has detail written for it.
 *
 * Idempotent in both directions: a capability that already has a post is left
 * alone, so editorial changes stand, and one whose detail is added later gets
 * its page on the next run. Nothing is deleted — a capability dropped from a
 * service keeps its page until somebody removes it deliberately.
 *
 * @return int Number created.
 */
function invergis_seed_capabilities() {
	$count = 0;

	foreach ( invergis_get_services() as $service ) {
		foreach ( $service['capabilities'] as $name ) {
			$detail = invergis_capability_detail( $service['slug'], $name );

			if ( ! $detail ) {
				continue;
			}

			if ( invergis_capability_post( $service['slug'], $name ) ) {
				continue;
			}

			$post_id = wp_insert_post(
				array(
					'post_type'    => 'capability',
					'post_status'  => 'publish',
					'post_title'   => $name,
					'post_name'    => invergis_capability_post_name( $service['slug'], $name ),
					'post_excerpt' => $detail['summary'],
					'post_content' => "<!-- wp:paragraph -->\n<p>" . esc_html( $detail['overview'] ) . "</p>\n<!-- /wp:paragraph -->",
				),
				true
			);

			if ( is_wp_error( $post_id ) ) {
				continue;
			}

			update_post_meta( $post_id, '_invergis_service', $service['slug'] );
			update_post_meta( $post_id, '_invergis_cap_slug', sanitize_title( $name ) );
			update_post_meta( $post_id, '_invergis_cap_name', $name );
			update_post_meta( $post_id, '_invergis_includes', implode( "\n", $detail['includes'] ) );
			update_post_meta( $post_id, '_invergis_outcomes', implode( "\n", $detail['outcomes'] ) );

			++$count;
		}
	}

	return $count;
}
