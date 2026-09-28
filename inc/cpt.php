<?php
/**
 * Custom post types and taxonomies.
 *
 * Services and industries are content-managed post types rather than hard-coded
 * arrays so the navigation, homepage grids and detail pages all move when an
 * administrator edits a single record.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Register every custom post type used by the theme.
 */
function invergis_register_post_types() {
	$common_supports = array( 'title', 'editor', 'excerpt', 'thumbnail', 'revisions', 'page-attributes', 'custom-fields' );

	register_post_type(
		'service',
		array(
			'labels'        => invergis_cpt_labels( __( 'Service', 'invergis' ), __( 'Services', 'invergis' ) ),
			'public'        => true,
			'show_in_rest'  => true,
			'menu_icon'     => 'dashicons-networking',
			'menu_position' => 21,
			'has_archive'   => 'services',
			'rewrite'       => array( 'slug' => 'services', 'with_front' => false ),
			'supports'      => $common_supports,
			'hierarchical'  => false,
		)
	);

	// Capabilities live under the service they belong to: one page each, at
	// /services/<service>/<capability>/. They are their own post type rather
	// than child services, so nothing that lists services has to filter them
	// out. `has_archive` is false — the service page is their index.
	register_post_type(
		'capability',
		array(
			'labels'        => invergis_cpt_labels( __( 'Capability', 'invergis' ), __( 'Capabilities', 'invergis' ) ),
			'public'        => true,
			'show_in_rest'  => true,
			'menu_icon'     => 'dashicons-list-view',
			'menu_position' => 25,
			'has_archive'   => false,
			// Placeholder: the real URL is built by invergis_capability_link().
			'rewrite'       => false,
			'supports'      => $common_supports,
			'hierarchical'  => false,
		)
	);

	register_post_type(
		'industry',
		array(
			'labels'        => invergis_cpt_labels( __( 'Industry', 'invergis' ), __( 'Industries', 'invergis' ) ),
			'public'        => true,
			'show_in_rest'  => true,
			'menu_icon'     => 'dashicons-building',
			'menu_position' => 22,
			'has_archive'   => 'industries',
			'rewrite'       => array( 'slug' => 'industries', 'with_front' => false ),
			'supports'      => $common_supports,
		)
	);

	register_post_type(
		'insight',
		array(
			'labels'        => invergis_cpt_labels( __( 'Insight', 'invergis' ), __( 'Insights', 'invergis' ) ),
			'public'        => true,
			'show_in_rest'  => true,
			'menu_icon'     => 'dashicons-lightbulb',
			'menu_position' => 23,
			'has_archive'   => 'insights',
			'rewrite'       => array( 'slug' => 'insights', 'with_front' => false ),
			'supports'      => array( 'title', 'editor', 'excerpt', 'thumbnail', 'revisions', 'author', 'comments', 'custom-fields' ),
			'taxonomies'    => array( 'insight_category', 'insight_tag' ),
		)
	);

	register_post_type(
		'case_study',
		array(
			'labels'        => invergis_cpt_labels( __( 'Case Study', 'invergis' ), __( 'Case Studies', 'invergis' ) ),
			'public'        => true,
			'show_in_rest'  => true,
			'menu_icon'     => 'dashicons-analytics',
			'menu_position' => 24,
			'has_archive'   => 'case-studies',
			'rewrite'       => array( 'slug' => 'case-studies', 'with_front' => false ),
			'supports'      => array( 'title', 'editor', 'excerpt', 'thumbnail', 'revisions', 'custom-fields' ),
			'taxonomies'    => array( 'insight_category' ),
		)
	);

	register_post_type(
		'job',
		array(
			'labels'        => invergis_cpt_labels( __( 'Job', 'invergis' ), __( 'Careers', 'invergis' ) ),
			'public'        => true,
			'show_in_rest'  => true,
			'menu_icon'     => 'dashicons-groups',
			'menu_position' => 25,
			'has_archive'   => 'careers',
			'rewrite'       => array( 'slug' => 'careers', 'with_front' => false ),
			'supports'      => array( 'title', 'editor', 'excerpt', 'revisions', 'custom-fields' ),
			'taxonomies'    => array( 'job_department', 'job_location' ),
		)
	);

	register_post_type(
		'whitepaper',
		array(
			'labels'        => invergis_cpt_labels( __( 'Whitepaper', 'invergis' ), __( 'Whitepapers', 'invergis' ) ),
			'public'        => true,
			'show_in_rest'  => true,
			'menu_icon'     => 'dashicons-media-document',
			'menu_position' => 26,
			'has_archive'   => 'whitepapers',
			'rewrite'       => array( 'slug' => 'whitepapers', 'with_front' => false ),
			'supports'      => array( 'title', 'editor', 'excerpt', 'thumbnail', 'revisions', 'custom-fields' ),
			'taxonomies'    => array( 'insight_category' ),
		)
	);
}
add_action( 'init', 'invergis_register_post_types' );

/**
 * Build a complete label set from a singular and plural name.
 *
 * @param string $singular Singular label.
 * @param string $plural   Plural label.
 * @return array<string,string>
 */
function invergis_cpt_labels( $singular, $plural ) {
	return array(
		'name'                  => $plural,
		'singular_name'         => $singular,
		'menu_name'             => $plural,
		'name_admin_bar'        => $singular,
		/* translators: %s: singular post type name. */
		'add_new_item'          => sprintf( __( 'Add New %s', 'invergis' ), $singular ),
		/* translators: %s: singular post type name. */
		'edit_item'             => sprintf( __( 'Edit %s', 'invergis' ), $singular ),
		/* translators: %s: singular post type name. */
		'new_item'              => sprintf( __( 'New %s', 'invergis' ), $singular ),
		/* translators: %s: singular post type name. */
		'view_item'             => sprintf( __( 'View %s', 'invergis' ), $singular ),
		/* translators: %s: plural post type name. */
		'view_items'            => sprintf( __( 'View %s', 'invergis' ), $plural ),
		/* translators: %s: plural post type name. */
		'search_items'          => sprintf( __( 'Search %s', 'invergis' ), $plural ),
		/* translators: %s: plural post type name in lower case. */
		'not_found'             => sprintf( __( 'No %s found.', 'invergis' ), strtolower( $plural ) ),
		/* translators: %s: plural post type name in lower case. */
		'not_found_in_trash'    => sprintf( __( 'No %s found in Trash.', 'invergis' ), strtolower( $plural ) ),
		/* translators: %s: plural post type name in lower case. */
		'all_items'             => sprintf( __( 'All %s', 'invergis' ), $plural ),
		/* translators: %s: singular post type name. */
		'featured_image'        => sprintf( __( '%s Image', 'invergis' ), $singular ),
		'set_featured_image'    => __( 'Set image', 'invergis' ),
		'remove_featured_image' => __( 'Remove image', 'invergis' ),
		'use_featured_image'    => __( 'Use as image', 'invergis' ),
		'archives'              => sprintf( __( '%s Archive', 'invergis' ), $singular ),
	);
}

/**
 * Register taxonomies shared across editorial post types.
 */
function invergis_register_taxonomies() {
	register_taxonomy(
		'insight_category',
		array( 'insight', 'case_study', 'whitepaper' ),
		array(
			'labels'            => invergis_tax_labels( __( 'Insight Category', 'invergis' ), __( 'Insight Categories', 'invergis' ) ),
			'hierarchical'      => true,
			'public'            => true,
			'show_in_rest'      => true,
			'show_admin_column' => true,
			'rewrite'           => array( 'slug' => 'insights/category', 'with_front' => false ),
		)
	);

	register_taxonomy(
		'insight_tag',
		array( 'insight', 'case_study', 'whitepaper' ),
		array(
			'labels'            => invergis_tax_labels( __( 'Insight Tag', 'invergis' ), __( 'Insight Tags', 'invergis' ) ),
			'hierarchical'      => false,
			'public'            => true,
			'show_in_rest'      => true,
			'show_admin_column' => true,
			'rewrite'           => array( 'slug' => 'insights/tag', 'with_front' => false ),
		)
	);

	register_taxonomy(
		'job_department',
		'job',
		array(
			'labels'            => invergis_tax_labels( __( 'Department', 'invergis' ), __( 'Departments', 'invergis' ) ),
			'hierarchical'      => true,
			'public'            => true,
			'show_in_rest'      => true,
			'show_admin_column' => true,
			'rewrite'           => array( 'slug' => 'careers/department', 'with_front' => false ),
		)
	);

	register_taxonomy(
		'job_location',
		'job',
		array(
			'labels'            => invergis_tax_labels( __( 'Location', 'invergis' ), __( 'Locations', 'invergis' ) ),
			'hierarchical'      => true,
			'public'            => true,
			'show_in_rest'      => true,
			'show_admin_column' => true,
			'rewrite'           => array( 'slug' => 'careers/location', 'with_front' => false ),
		)
	);
}
add_action( 'init', 'invergis_register_taxonomies' );

/**
 * Build a taxonomy label set.
 *
 * @param string $singular Singular label.
 * @param string $plural   Plural label.
 * @return array<string,string>
 */
function invergis_tax_labels( $singular, $plural ) {
	return array(
		'name'          => $plural,
		'singular_name' => $singular,
		'menu_name'     => $plural,
		/* translators: %s: plural taxonomy name. */
		'search_items'  => sprintf( __( 'Search %s', 'invergis' ), $plural ),
		/* translators: %s: plural taxonomy name. */
		'all_items'     => sprintf( __( 'All %s', 'invergis' ), $plural ),
		/* translators: %s: singular taxonomy name. */
		'edit_item'     => sprintf( __( 'Edit %s', 'invergis' ), $singular ),
		/* translators: %s: singular taxonomy name. */
		'update_item'   => sprintf( __( 'Update %s', 'invergis' ), $singular ),
		/* translators: %s: singular taxonomy name. */
		'add_new_item'  => sprintf( __( 'Add New %s', 'invergis' ), $singular ),
		/* translators: %s: singular taxonomy name. */
		'new_item_name' => sprintf( __( 'New %s Name', 'invergis' ), $singular ),
		/* translators: %s: plural taxonomy name in lower case. */
		'not_found'     => sprintf( __( 'No %s found.', 'invergis' ), strtolower( $plural ) ),
	);
}

/**
 * Flush rewrite rules once after the post types exist, so the pretty
 * /services/… and /industries/… permalinks resolve on first load.
 */
function invergis_maybe_flush_rewrites() {
	if ( get_option( 'invergis_rewrites_version' ) === INVERGIS_VERSION ) {
		return;
	}

	invergis_register_post_types();
	invergis_register_taxonomies();
	flush_rewrite_rules();
	update_option( 'invergis_rewrites_version', INVERGIS_VERSION );
}
add_action( 'after_switch_theme', 'invergis_maybe_flush_rewrites' );
add_action( 'admin_init', 'invergis_maybe_flush_rewrites' );

/**
 * Clean up the one-shot flush flag when the theme is deactivated.
 */
function invergis_switch_theme_cleanup() {
	delete_option( 'invergis_rewrites_version' );
	delete_option( 'invergis_migrations' );
	flush_rewrite_rules();
}
add_action( 'switch_theme', 'invergis_switch_theme_cleanup' );

/**
 * Route /services/<service>/<capability>/ to the capability post.
 *
 * A capability's slug is stored prefixed with its service — `cloud-cloud-
 * strategy` — because post names are unique per post type, and the same
 * capability can genuinely belong to two services (Cloud Strategy is offered
 * by both Cloud Transformation and IT Consulting). The prefix keeps them
 * distinct in the database while the URL shows only the readable half.
 *
 * The rule is added at the top so it beats the page catch-all, and skips the
 * segments WordPress reserves, so archive pagination and feeds still work.
 */
function invergis_capability_rewrite() {
	add_rewrite_rule(
		'^services/([^/]+)/(?!page/|feed/|embed/|attachment/)([^/]+)/?$',
		'index.php?capability=$matches[1]-$matches[2]',
		'top'
	);
}
add_action( 'init', 'invergis_capability_rewrite' );

/**
 * Build a capability's permalink from the service it belongs to.
 *
 * @param string  $url  Default URL.
 * @param WP_Post $post Post object.
 * @return string
 */
function invergis_capability_link( $url, $post ) {
	if ( ! $post || 'capability' !== $post->post_type ) {
		return $url;
	}

	$service = get_post_meta( $post->ID, '_invergis_service', true );
	$slug    = get_post_meta( $post->ID, '_invergis_cap_slug', true );

	if ( ! $service || ! $slug ) {
		return $url;
	}

	return home_url( user_trailingslashit( 'services/' . $service . '/' . $slug ) );
}
add_filter( 'post_type_link', 'invergis_capability_link', 10, 2 );
