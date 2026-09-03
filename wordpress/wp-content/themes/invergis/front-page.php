<?php
/**
 * The homepage.
 *
 * Sections are individually switchable from Customizer → Invergis Theme →
 * Homepage Sections, and each one is a template part so it can be reordered,
 * removed by a child theme, or reused inside an Elementor widget.
 *
 * If a static page is assigned as the front page and it contains block or
 * Elementor content, that content is rendered instead — so a page builder can
 * take the homepage over without editing this file.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

$invergis_front_id      = (int) get_option( 'page_on_front' );
$invergis_builder_owned = $invergis_front_id
	&& ( invergis_page_built_with_elementor( $invergis_front_id ) || invergis_page_has_blocks( $invergis_front_id ) );

if ( $invergis_builder_owned ) {
	while ( have_posts() ) {
		the_post();
		the_content();
	}
} else {
	get_template_part( 'template-parts/home/hero' );

	if ( invergis_mod( 'show_capabilities', true ) ) {
		get_template_part( 'template-parts/home/capabilities-strip' );
	}

	if ( invergis_mod( 'show_intro', true ) ) {
		get_template_part( 'template-parts/home/intro' );
	}

	if ( invergis_mod( 'show_services', true ) ) {
		get_template_part( 'template-parts/home/services' );
	}

	if ( invergis_mod( 'show_ai', true ) ) {
		get_template_part( 'template-parts/home/ai' );
	}

	if ( invergis_mod( 'show_why', true ) ) {
		get_template_part( 'template-parts/home/why' );
	}

	if ( invergis_mod( 'show_digital', true ) ) {
		get_template_part( 'template-parts/home/capabilities' );
	}

	if ( invergis_mod( 'show_industries', true ) ) {
		get_template_part( 'template-parts/home/industries' );
	}

	if ( invergis_mod( 'show_approach', true ) ) {
		get_template_part( 'template-parts/home/approach' );
	}

	if ( invergis_mod( 'show_insights', true ) ) {
		get_template_part( 'template-parts/home/insights' );
	}

	get_template_part( 'template-parts/home/cta' );

	if ( invergis_mod( 'show_contact', true ) ) {
		get_template_part( 'template-parts/home/contact' );
	}
}

get_footer();
