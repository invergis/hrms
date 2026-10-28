<?php
/**
 * Theme setup: supports, navigation menus, sidebars and image sizes.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Register theme supports and translation files.
 */
function invergis_setup() {
	load_theme_textdomain( 'invergis', INVERGIS_DIR . 'languages' );

	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support( 'automatic-feed-links' );
	add_theme_support( 'customize-selective-refresh-widgets' );
	add_theme_support( 'responsive-embeds' );
	add_theme_support( 'align-wide' );
	add_theme_support( 'wp-block-styles' );
	add_theme_support( 'editor-styles' );
	add_editor_style( 'assets/css/editor.css' );

	add_theme_support(
		'html5',
		array( 'search-form', 'comment-form', 'comment-list', 'gallery', 'caption', 'style', 'script', 'navigation-widgets' )
	);

	add_theme_support(
		'custom-logo',
		array(
			'height'               => 44,
			'width'                => 200,
			'flex-height'          => true,
			'flex-width'           => true,
			'unlink-homepage-logo' => false,
		)
	);

	// Brand palette exposed to the block editor so authored content stays on-brand.
	add_theme_support(
		'editor-color-palette',
		array(
			array(
				'name'  => __( 'Brand Blue', 'invergis' ),
				'slug'  => 'brand',
				'color' => '#0E65A7',
			),
			array(
				'name'  => __( 'Deep Navy', 'invergis' ),
				'slug'  => 'navy',
				'color' => '#1c242c',
			),
			array(
				'name'  => __( 'Navy Elevated', 'invergis' ),
				'slug'  => 'navy-elevated',
				'color' => '#0B2239',
			),
			array(
				'name'  => __( 'Ink', 'invergis' ),
				'slug'  => 'ink',
				'color' => '#102A43',
			),
			array(
				'name'  => __( 'Slate', 'invergis' ),
				'slug'  => 'slate',
				'color' => '#334155',
			),
			array(
				'name'  => __( 'Muted', 'invergis' ),
				'slug'  => 'muted',
				'color' => '#526579',
			),
			array(
				'name'  => __( 'Page', 'invergis' ),
				'slug'  => 'page',
				'color' => '#F7FAFF',
			),
			array(
				'name'  => __( 'Mist', 'invergis' ),
				'slug'  => 'mist',
				'color' => '#EDF5FD',
			),
			array(
				'name'  => __( 'White', 'invergis' ),
				'slug'  => 'white',
				'color' => '#FFFFFF',
			),
		)
	);
	add_theme_support( 'disable-custom-colors' );
	add_theme_support( 'editor-font-sizes', array(
		array( 'name' => __( 'Small', 'invergis' ),  'slug' => 'small',  'size' => 14 ),
		array( 'name' => __( 'Normal', 'invergis' ), 'slug' => 'normal', 'size' => 17 ),
		array( 'name' => __( 'Large', 'invergis' ),  'slug' => 'large',  'size' => 22 ),
		array( 'name' => __( 'Display', 'invergis' ), 'slug' => 'display', 'size' => 40 ),
	) );

	register_nav_menus(
		array(
			'primary'          => __( 'Primary Navigation', 'invergis' ),
			'footer_company'   => __( 'Footer — Company', 'invergis' ),
			'footer_services'  => __( 'Footer — Services', 'invergis' ),
			'footer_industries'=> __( 'Footer — Industries', 'invergis' ),
			'footer_resources' => __( 'Footer — Resources', 'invergis' ),
			'legal'            => __( 'Footer — Legal', 'invergis' ),
		)
	);

	// 16:10 editorial crops used by insight and case-study cards.
	add_image_size( 'invergis-card', 720, 450, true );
	add_image_size( 'invergis-feature', 1120, 700, true );
	add_image_size( 'invergis-mega', 480, 300, true );
}
add_action( 'after_setup_theme', 'invergis_setup' );

/**
 * Constrain the default content width used by embeds.
 */
function invergis_content_width() {
	$GLOBALS['content_width'] = apply_filters( 'invergis_content_width', 800 );
}
add_action( 'after_setup_theme', 'invergis_content_width', 0 );

/**
 * Make the custom image sizes selectable in the media modal.
 *
 * @param array $sizes Existing size choices.
 * @return array
 */
function invergis_custom_image_size_names( $sizes ) {
	return array_merge(
		$sizes,
		array(
			'invergis-card'    => __( 'Card (720×450)', 'invergis' ),
			'invergis-feature' => __( 'Feature (1120×700)', 'invergis' ),
		)
	);
}
add_filter( 'image_size_names_choose', 'invergis_custom_image_size_names' );

/**
 * Register widget areas.
 */
function invergis_widgets_init() {
	register_sidebar(
		array(
			'name'          => __( 'Insights Sidebar', 'invergis' ),
			'id'            => 'insights-sidebar',
			'description'   => __( 'Displayed alongside single insights and the insights archive.', 'invergis' ),
			'before_widget' => '<section id="%1$s" class="widget %2$s">',
			'after_widget'  => '</section>',
			'before_title'  => '<h2 class="widget__title">',
			'after_title'   => '</h2>',
		)
	);

	register_sidebar(
		array(
			'name'          => __( 'Footer Extra', 'invergis' ),
			'id'            => 'footer-extra',
			'description'   => __( 'Optional widget area rendered above the footer legal bar — useful for accreditations or office listings.', 'invergis' ),
			'before_widget' => '<div id="%1$s" class="widget %2$s">',
			'after_widget'  => '</div>',
			'before_title'  => '<h2 class="widget__title">',
			'after_title'   => '</h2>',
		)
	);
}
add_action( 'widgets_init', 'invergis_widgets_init' );

/**
 * Add structural classes the stylesheet and header script rely on.
 *
 * @param array $classes Body classes.
 * @return array
 */
function invergis_body_classes( $classes ) {
	if ( invergis_has_transparent_header() ) {
		$classes[] = 'has-transparent-header';
	}

	if ( ! is_active_sidebar( 'insights-sidebar' ) ) {
		$classes[] = 'no-sidebar';
	}

	return $classes;
}
add_filter( 'body_class', 'invergis_body_classes' );

/**
 * Whether the header sits transparently over the hero on this view.
 *
 * Off by default: the header is a solid white bar on every page. Turning the
 * setting on restores the transparent-over-hero treatment for templates that
 * open with a dark hero.
 *
 * @return bool
 */
function invergis_has_transparent_header() {
	if ( ! invergis_mod( 'header_transparent', false ) ) {
		return false;
	}

	$transparent = is_front_page()
		|| is_singular( array( 'service', 'industry' ) )
		|| is_post_type_archive( array( 'service', 'industry', 'insight', 'job' ) )
		|| is_page_template( array( 'page-templates/template-contact.php', 'page-templates/template-careers.php' ) );

	/**
	 * Filter whether the current view uses the transparent-over-hero header.
	 *
	 * @param bool $transparent Whether the header starts transparent.
	 */
	return (bool) apply_filters( 'invergis_has_transparent_header', $transparent );
}

/**
 * Trim the excerpt to a card-friendly length and use a typographic ellipsis.
 *
 * @param string $more Default "more" string.
 * @return string
 */
function invergis_excerpt_more( $more ) {
	return is_admin() ? $more : '…';
}
add_filter( 'excerpt_more', 'invergis_excerpt_more' );

/**
 * Excerpt length tuned for the two-line card layout.
 *
 * @param int $length Default length.
 * @return int
 */
function invergis_excerpt_length( $length ) {
	return is_admin() ? $length : 28;
}
add_filter( 'excerpt_length', 'invergis_excerpt_length' );

/**
 * Show 9 insights per archive page.
 *
 * @param WP_Query $query The query being prepared.
 */
function invergis_archive_query( $query ) {
	if ( is_admin() || ! $query->is_main_query() ) {
		return;
	}

	if ( $query->is_post_type_archive( 'insight' ) || $query->is_tax( array( 'insight_category', 'insight_tag' ) ) ) {
		$query->set( 'posts_per_page', 9 );
	}

	if ( $query->is_post_type_archive( array( 'service', 'industry' ) ) ) {
		$query->set( 'posts_per_page', -1 );
		$query->set( 'orderby', 'menu_order' );
		$query->set( 'order', 'ASC' );
	}

	if ( $query->is_post_type_archive( 'job' ) ) {
		$query->set( 'posts_per_page', 20 );
	}
}
add_action( 'pre_get_posts', 'invergis_archive_query' );

/**
 * Comments, off.
 *
 * This is a corporate marketing site: an insight carries a byline and a call
 * to action, not a discussion. Dropping `comments_template()` from the
 * templates stops the theme rendering a form, but a block, a plugin or a feed
 * can still open one on its own — so comments are closed at the source, the
 * existing ones are hidden, and the admin screens that manage them go too.
 *
 * `comments.php` stays in the theme. Nothing calls it while this is in force,
 * and it is what renders a styled thread if a site ever filters comments back
 * on rather than falling back to WordPress's unstyled default.
 */
function invergis_comments_closed() {
	return (bool) apply_filters( 'invergis_comments_open', false );
}

/**
 * Report every post as closed to comments and pings.
 *
 * @param bool $open Whether comments are open.
 * @return bool
 */
function invergis_close_comments( $open ) {
	return invergis_comments_closed() ? $open : false;
}
add_filter( 'comments_open', 'invergis_close_comments', 20 );
add_filter( 'pings_open', 'invergis_close_comments', 20 );

/**
 * Hide any comment already in the database.
 *
 * Closing comments stops new ones; a site that carried a thread before would
 * otherwise keep showing it.
 *
 * @param array $comments Comments for the post.
 * @return array
 */
function invergis_hide_existing_comments( $comments ) {
	return invergis_comments_closed() ? $comments : array();
}
add_filter( 'comments_array', 'invergis_hide_existing_comments', 20 );

/**
 * Take comment support off every post type, and the menus with it.
 */
function invergis_remove_comment_support() {
	if ( invergis_comments_closed() ) {
		return;
	}

	foreach ( get_post_types() as $type ) {
		if ( post_type_supports( $type, 'comments' ) ) {
			remove_post_type_support( $type, 'comments' );
			remove_post_type_support( $type, 'trackbacks' );
		}
	}
}
add_action( 'init', 'invergis_remove_comment_support', 20 );

/**
 * Drop the Comments screen and its dashboard furniture.
 */
function invergis_remove_comments_admin() {
	if ( invergis_comments_closed() ) {
		return;
	}

	remove_menu_page( 'edit-comments.php' );
	remove_meta_box( 'dashboard_recent_comments', 'dashboard', 'normal' );
}
add_action( 'admin_menu', 'invergis_remove_comments_admin', 20 );

/**
 * And the comments item in the admin bar.
 */
function invergis_remove_comments_admin_bar( $bar ) {
	if ( ! invergis_comments_closed() ) {
		$bar->remove_node( 'comments' );
	}
}
add_action( 'admin_bar_menu', 'invergis_remove_comments_admin_bar', 999 );
