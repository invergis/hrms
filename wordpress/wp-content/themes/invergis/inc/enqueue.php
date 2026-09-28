<?php
/**
 * Asset loading.
 *
 * Two stylesheets and three scripts, each loaded only where it is used:
 * `main` carries the design system, header, footer and cards and is always
 * needed; `sections` carries the marketing section layouts and only loads on
 * templates that render them.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * The cache-busting version for one of the theme's own files.
 *
 * The theme version alone is not enough: it changes when a release is cut,
 * while a stylesheet changes whenever it is edited. Keying on the file's own
 * modification time means a browser, a page cache or a CDN that is holding the
 * previous file is handed a new URL the moment the file differs — which is the
 * difference between a design change appearing and a visitor seeing new markup
 * styled by old CSS.
 *
 * Falls back to the theme version if the file cannot be stat'ed.
 *
 * @param string $path Path relative to the theme root, e.g. `assets/css/main.css`.
 * @return string
 */
function invergis_asset_version( $path ) {
	static $versions = array();

	if ( isset( $versions[ $path ] ) ) {
		return $versions[ $path ];
	}

	$file = INVERGIS_DIR . ltrim( $path, '/' );
	$time = is_readable( $file ) ? filemtime( $file ) : false;

	$versions[ $path ] = $time ? INVERGIS_VERSION . '.' . $time : INVERGIS_VERSION;

	return $versions[ $path ];
}

/**
 * Whether the current view renders marketing sections.
 *
 * @return bool
 */
function invergis_needs_sections() {
	$needed = is_front_page()
		|| is_singular( array( 'service', 'capability', 'industry', 'case_study', 'job' ) )
		|| is_post_type_archive( array( 'service', 'industry', 'job', 'insight', 'case_study' ) )
		|| is_tax( array( 'insight_category', 'insight_tag', 'job_department', 'job_location' ) )
		|| is_page_template(
			array(
				'page-templates/template-about.php',
				'page-templates/template-approach.php',
				'page-templates/template-culture.php',
				'page-templates/template-contact.php',
				'page-templates/template-careers.php',
				'page-templates/template-full.php',
			)
		)
		|| is_404()
		// A page built in Elementor can carry any of the theme's section
		// widgets, whatever template it is on.
		|| ( is_singular() && invergis_page_built_with_elementor( get_queried_object_id() ) );

	/**
	 * Filter whether the section stylesheet loads for the current view.
	 *
	 * @param bool $needed Whether section styles are required.
	 */
	return (bool) apply_filters( 'invergis_needs_sections', $needed );
}

/**
 * Register and enqueue front-end assets.
 */
function invergis_enqueue_assets() {
	$fonts_url = invergis_fonts_url();
	if ( $fonts_url ) {
		wp_enqueue_style( 'invergis-fonts', $fonts_url, array(), null ); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion -- Google Fonts URLs are versioned upstream.
	}

	wp_enqueue_style( 'invergis-main', INVERGIS_URI . 'assets/css/main.css', array(), invergis_asset_version( 'assets/css/main.css' ) );
	wp_add_inline_style( 'invergis-main', invergis_dynamic_css() );

	if ( invergis_needs_sections() ) {
		wp_enqueue_style( 'invergis-sections', INVERGIS_URI . 'assets/css/sections.css', array( 'invergis-main' ), invergis_asset_version( 'assets/css/sections.css' ) );
	}

	wp_enqueue_script( 'invergis-navigation', INVERGIS_URI . 'assets/js/navigation.js', array(), invergis_asset_version( 'assets/js/navigation.js' ), true );
	wp_script_add_data( 'invergis-navigation', 'defer', true );

	wp_localize_script(
		'invergis-navigation',
		'invergisNav',
		array(
			'closeLabel' => __( 'Close menu', 'invergis' ),
			'openLabel'  => __( 'Open menu', 'invergis' ),
			'breakpoint' => 1200,
		)
	);

	if ( invergis_needs_sections() || is_page() ) {
		wp_enqueue_script( 'invergis-reveal', INVERGIS_URI . 'assets/js/reveal.js', array(), invergis_asset_version( 'assets/js/reveal.js' ), true );
		wp_script_add_data( 'invergis-reveal', 'defer', true );
	}

	// The mega menus are in the header, so they are on every page the header is.
	wp_enqueue_script( 'invergis-mega', INVERGIS_URI . 'assets/js/mega.js', array(), invergis_asset_version( 'assets/js/mega.js' ), true );
	wp_script_add_data( 'invergis-mega', 'defer', true );

	// Registered, not enqueued: the Our Approach section asks for it when it
	// renders, because an Elementor widget can place that section on any page.
	wp_register_script( 'invergis-approach', INVERGIS_URI . 'assets/js/approach.js', array(), invergis_asset_version( 'assets/js/approach.js' ), true );
	wp_script_add_data( 'invergis-approach', 'defer', true );

	// The explorer is the only thing that needs it, and it lives on one view.
	if ( is_post_type_archive( 'service' ) ) {
		wp_enqueue_script( 'invergis-tabs', INVERGIS_URI . 'assets/js/tabs.js', array(), invergis_asset_version( 'assets/js/tabs.js' ), true );
		wp_script_add_data( 'invergis-tabs', 'defer', true );
	}

	if ( invergis_page_has_form() ) {
		wp_enqueue_script( 'invergis-form', INVERGIS_URI . 'assets/js/form.js', array(), invergis_asset_version( 'assets/js/form.js' ), true );
		wp_script_add_data( 'invergis-form', 'defer', true );

		wp_localize_script(
			'invergis-form',
			'invergisForm',
			array(
				'messages' => array(
					'required' => __( 'This field is required.', 'invergis' ),
					'email'    => __( 'Enter a valid business email address.', 'invergis' ),
					'business' => __( 'Please use your company email address.', 'invergis' ),
					'phone'    => __( 'Enter a valid phone number.', 'invergis' ),
					'sending'  => __( 'Sending…', 'invergis' ),
				),
				'blockedDomains' => invergis_blocked_email_domains(),
			)
		);

		$site_key = get_theme_mod( 'invergis_recaptcha_site_key', '' );
		if ( $site_key ) {
			wp_enqueue_script(
				'invergis-recaptcha',
				'https://www.google.com/recaptcha/api.js?render=' . rawurlencode( $site_key ),
				array(),
				null, // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion -- Versioned by Google.
				true
			);
			wp_add_inline_script(
				'invergis-form',
				'window.invergisRecaptchaKey=' . wp_json_encode( $site_key ) . ';',
				'before'
			);
		}
	}

	if ( is_singular() && comments_open() && get_option( 'thread_comments' ) ) {
		wp_enqueue_script( 'comment-reply' );
	}
}
add_action( 'wp_enqueue_scripts', 'invergis_enqueue_assets' );

/**
 * Whether the current view renders the inquiry form.
 *
 * @return bool
 */
function invergis_page_has_form() {
	$has_form = is_page_template( 'page-templates/template-contact.php' ) || is_front_page();

	if ( ! $has_form && is_singular() ) {
		$post = get_post();
		if ( $post && has_shortcode( $post->post_content, 'invergis_contact_form' ) ) {
			$has_form = true;
		}
	}

	/**
	 * Filter whether contact form assets load for the current view.
	 *
	 * @param bool $has_form Whether the form is present.
	 */
	return (bool) apply_filters( 'invergis_page_has_form', $has_form );
}

/**
 * Build the Google Fonts URL for the selected typeface.
 *
 * Returns an empty string when the customizer opts into the system font stack,
 * which removes the third-party request entirely.
 *
 * @return string
 */
function invergis_fonts_url() {
	$family = get_theme_mod( 'invergis_font_family', 'inter' );

	if ( 'system' === $family ) {
		return '';
	}

	$families = array(
		'inter'    => 'Inter:wght@400;500;600;700',
		'manrope'  => 'Manrope:wght@400;500;600;700;800',
		'jakarta'  => 'Plus Jakarta Sans:wght@400;500;600;700;800',
	);

	if ( ! isset( $families[ $family ] ) ) {
		return '';
	}

	return add_query_arg(
		array(
			'family'  => rawurlencode( $families[ $family ] ),
			'display' => 'swap',
		),
		'https://fonts.googleapis.com/css2'
	);
}

/**
 * Preconnect to the font CDN so the swap happens as early as possible.
 *
 * @param array  $urls           URLs to print.
 * @param string $relation_type  Resource hint type.
 * @return array
 */
function invergis_resource_hints( $urls, $relation_type ) {
	if ( 'preconnect' === $relation_type && invergis_fonts_url() ) {
		$urls[] = array( 'href' => 'https://fonts.gstatic.com', 'crossorigin' );
		$urls[] = array( 'href' => 'https://fonts.googleapis.com' );
	}

	return $urls;
}
add_filter( 'wp_resource_hints', 'invergis_resource_hints', 10, 2 );

/**
 * Customizer-driven CSS custom properties.
 *
 * Only the values an administrator can change are emitted inline; the rest of
 * the design system lives in the cacheable stylesheet.
 *
 * @return string
 */
function invergis_dynamic_css() {
	$primary = get_theme_mod( 'invergis_color_primary', '#0E65A7' );
	$dark    = get_theme_mod( 'invergis_color_dark', '#1c242c' );
	$family  = get_theme_mod( 'invergis_font_family', 'inter' );

	$stacks = array(
		'inter'   => "'Inter', ",
		'manrope' => "'Manrope', ",
		'jakarta' => "'Plus Jakarta Sans', ",
		'system'  => '',
	);
	$stack = isset( $stacks[ $family ] ) ? $stacks[ $family ] : $stacks['inter'];

	$css = ':root{';
	$css .= '--iv-primary:' . sanitize_hex_color( $primary ) . ';';
	$css .= '--iv-primary-dark:' . invergis_shade( $primary, -0.18 ) . ';';
	$css .= '--iv-primary-light:' . invergis_shade( $primary, 0.86 ) . ';';
	$css .= '--iv-primary-rgb:' . implode( ',', invergis_hex_to_rgb( $primary ) ) . ';';
	$css .= '--iv-navy:' . sanitize_hex_color( $dark ) . ';';
	$css .= '--iv-font:' . $stack . 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;';
	$css .= '}';

	return $css;
}

/**
 * Convert a hex colour to an RGB triplet.
 *
 * @param string $hex Hex colour.
 * @return array{0:int,1:int,2:int}
 */
function invergis_hex_to_rgb( $hex ) {
	$hex = ltrim( (string) sanitize_hex_color( $hex ), '#' );

	if ( 3 === strlen( $hex ) ) {
		$hex = $hex[0] . $hex[0] . $hex[1] . $hex[1] . $hex[2] . $hex[2];
	}

	if ( 6 !== strlen( $hex ) ) {
		return array( 14, 101, 167 );
	}

	return array(
		hexdec( substr( $hex, 0, 2 ) ),
		hexdec( substr( $hex, 2, 2 ) ),
		hexdec( substr( $hex, 4, 2 ) ),
	);
}

/**
 * Lighten (positive amount) or darken (negative amount) a hex colour.
 *
 * @param string $hex    Hex colour.
 * @param float  $amount Between -1 and 1.
 * @return string Hex colour.
 */
function invergis_shade( $hex, $amount ) {
	$channels = invergis_hex_to_rgb( $hex );

	foreach ( $channels as $index => $value ) {
		$value = ( $amount >= 0 )
			? $value + ( 255 - $value ) * $amount
			: $value * ( 1 + $amount );

		$channels[ $index ] = max( 0, min( 255, (int) round( $value ) ) );
	}

	return vsprintf( '#%02x%02x%02x', $channels );
}

/**
 * Add `defer` to scripts that registered the flag.
 *
 * @param string $tag    Script tag.
 * @param string $handle Script handle.
 * @return string
 */
function invergis_defer_scripts( $tag, $handle ) {
	if ( wp_scripts()->get_data( $handle, 'defer' ) && false === strpos( $tag, ' defer' ) ) {
		$tag = str_replace( ' src=', ' defer src=', $tag );
	}

	return $tag;
}
add_filter( 'script_loader_tag', 'invergis_defer_scripts', 10, 2 );

/**
 * Drop the emoji detection script; it costs a request and a payload the theme
 * never uses.
 */
function invergis_disable_emojis() {
	remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
	remove_action( 'wp_print_styles', 'print_emoji_styles' );
	remove_action( 'admin_print_scripts', 'print_emoji_detection_script' );
	remove_action( 'admin_print_styles', 'print_emoji_styles' );
	remove_filter( 'the_content_feed', 'wp_staticize_emoji' );
	remove_filter( 'comment_text_rss', 'wp_staticize_emoji' );
}
add_action( 'init', 'invergis_disable_emojis' );

/**
 * Editor styles for the block editor, matching front-end typography.
 */
function invergis_editor_assets() {
	$fonts_url = invergis_fonts_url();
	if ( $fonts_url ) {
		wp_enqueue_style( 'invergis-editor-fonts', $fonts_url, array(), null ); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion
	}
}
add_action( 'enqueue_block_editor_assets', 'invergis_editor_assets' );
