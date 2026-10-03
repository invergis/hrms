<?php
/**
 * How the theme behaves when the recommended plugins are present.
 *
 * Every hook here is guarded, and every call into a plugin is behind a
 * `function_exists` or `defined` check: with the plugin absent the file is
 * inert, and a plugin that renames the function the theme calls degrades to the
 * behaviour the theme has without it rather than fataling.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/* -------------------------------------------------------------------------
 * Spam filtering — CleanTalk.
 * ---------------------------------------------------------------------- */

/**
 * Ask CleanTalk whether an inquiry is spam.
 *
 * The theme's own defences — honeypot, minimum completion time, per-IP rate
 * limit and optional reCAPTCHA — run first and are not replaced by this; this
 * is the verdict of a service that has seen the sender before.
 *
 * `apbct_base_call()` is CleanTalk's documented entry point for a form the
 * plugin does not know about. Where it is missing, the theme returns the
 * verdict it was given, which is "not spam" — a plugin that cannot be asked
 * must not block a real inquiry. CleanTalk's own "custom contact forms"
 * setting covers this form too, so protection does not depend on this bridge.
 *
 * @param bool  $is_spam Verdict so far.
 * @param array $values  Sanitized submission values.
 * @return bool
 */
function invergis_cleantalk_inquiry_check( $is_spam, $values ) {
	if ( $is_spam || ! function_exists( 'apbct_base_call' ) ) {
		return $is_spam;
	}

	$name = trim( ( isset( $values['first_name'] ) ? $values['first_name'] : '' ) . ' ' . ( isset( $values['last_name'] ) ? $values['last_name'] : '' ) );

	if ( '' === $name && isset( $values['name'] ) ) {
		$name = $values['name'];
	}

	$result = apbct_base_call(
		array(
			'message'         => isset( $values['message'] ) ? $values['message'] : '',
			'sender_email'    => isset( $values['email'] ) ? $values['email'] : '',
			'sender_nickname' => $name,
			'post_info'       => array( 'comment_type' => 'contact_form_invergis' ),
		)
	);

	// The shape is CleanTalk's, so read it defensively: anything other than a
	// clear "this is spam" leaves the inquiry alone.
	if ( is_array( $result ) && isset( $result['ct_result'] ) && is_object( $result['ct_result'] ) ) {
		return isset( $result['ct_result']->allow ) && ! $result['ct_result']->allow;
	}

	return $is_spam;
}
add_filter( 'invergis_inquiry_is_spam', 'invergis_cleantalk_inquiry_check', 10, 2 );

/* -------------------------------------------------------------------------
 * Page caching — LiteSpeed Cache.
 * ---------------------------------------------------------------------- */

/**
 * Keep pages carrying the inquiry form out of the page cache.
 *
 * The form carries a nonce, which is valid for a day at most and is tied to the
 * visitor. Served from a cache it eventually fails verification, and the
 * visitor is told their session expired on a form they have only just opened.
 *
 * Called from the form renderer rather than from a template condition, so it
 * covers the contact page, the homepage block, the Elementor widget and
 * anywhere else the form is placed.
 */
function invergis_no_cache_inquiry() {
	if ( is_admin() ) {
		return;
	}

	// LiteSpeed Cache.
	do_action( 'litespeed_control_set_nocache', 'Invergis inquiry form carries a nonce' );

	// The constants other caches read. Defined late, which is why this runs at
	// render time rather than on `init`.
	foreach ( array( 'DONOTCACHEPAGE', 'DONOTROCKETOPTIMIZE' ) as $constant ) {
		if ( ! defined( $constant ) ) {
			define( $constant, true );
		}
	}
}
add_action( 'invergis_inquiry_form_rendered', 'invergis_no_cache_inquiry' );

/**
 * Purge a record's own page, and the lists it appears on, when it is saved.
 *
 * Editing a service changes the service page, the services archive, the
 * homepage cards and the mega menu in every page's header — so the record's own
 * purge is not enough, and LiteSpeed is asked to drop everything. A site
 * without LiteSpeed does nothing here.
 *
 * @param int     $post_id Saved post ID.
 * @param WP_Post $post    Saved post.
 */
function invergis_purge_cache_on_save( $post_id, $post ) {
	if ( wp_is_post_revision( $post_id ) || wp_is_post_autosave( $post_id ) ) {
		return;
	}

	$types = array( 'service', 'capability', 'industry', 'insight', 'case_study', 'job', 'whitepaper', 'page' );

	if ( ! in_array( $post->post_type, $types, true ) ) {
		return;
	}

	if ( ! defined( 'LSCWP_V' ) ) {
		return;
	}

	do_action( 'litespeed_purge_all' );
}
add_action( 'save_post', 'invergis_purge_cache_on_save', 10, 2 );

/* -------------------------------------------------------------------------
 * Forms — Contact Form 7.
 * ---------------------------------------------------------------------- */

/**
 * Carry the theme's form styling onto any Contact Form 7 form.
 *
 * CF7 inherits the theme's field styling already, because the theme styles the
 * elements rather than its own classes. What it does not inherit is the layout,
 * the submit button and the validation messages, which is what this adds.
 *
 * Loaded on a page that has a form, by either of two tests. CF7 only enqueues
 * its own stylesheet where a form is, so that handle being queued is the
 * reliable signal — and it catches a form placed by a block or an Elementor
 * widget, which no shortcode scan would see. The shortcode scan is the fallback
 * for a site that has turned CF7's own stylesheet off.
 *
 * Runs late for the same reason: CF7 must have decided first.
 */
function invergis_cf7_styles() {
	if ( is_admin() ) {
		return;
	}

	$has_form = wp_style_is( 'contact-form-7', 'enqueued' ) || wp_script_is( 'contact-form-7', 'enqueued' );

	if ( ! $has_form ) {
		$post = get_post();

		$has_form = $post && has_shortcode( (string) $post->post_content, 'contact-form-7' );
	}

	if ( ! $has_form || ! invergis_plugin_active( 'contact-form-7' ) ) {
		return;
	}

	wp_enqueue_style(
		'invergis-cf7',
		INVERGIS_URI . 'assets/css/contact-form-7.css',
		array( 'invergis-main' ),
		invergis_asset_version( 'assets/css/contact-form-7.css' )
	);
}
add_action( 'wp_enqueue_scripts', 'invergis_cf7_styles', 99 );
