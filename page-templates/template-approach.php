<?php
/**
 * Template Name: Our Approach
 * Template Post Type: page
 *
 * Our Approach on its own page, under Who We Are. It used to be a section of
 * the About page; it is long enough, and asked for often enough on its own,
 * to be somewhere a link can point at.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();

	if ( invergis_page_built_with_elementor( get_the_ID() ) ) {
		the_content();
		get_footer();
		return;
	}

	invergis_page_hero(
		array(
			'eyebrow'         => __( 'Who We Are', 'invergis' ),
			'title'           => get_the_title() ? get_the_title() : __( 'Our Approach', 'invergis' ),
			'text'            => has_excerpt()
				? get_the_excerpt()
				: __( 'Five phases, run in this order on every engagement — and what you are left holding at the end of each one.', 'invergis' ),
			'primary_label'   => invergis_cta_label(),
			'primary_url'     => invergis_cta_url(),
			'secondary_label' => __( 'Explore Our Services', 'invergis' ),
			'secondary_url'   => invergis_services_url(),
		)
	);

	get_template_part( 'template-parts/about/approach' );

	// Whatever the client adds to the page renders after the phases, so the
	// page stays editable without code.
	get_template_part(
		'template-parts/service/overview',
		null,
		array(
			'eyebrow'  => __( 'In practice', 'invergis' ),
			'overview' => '',
			'content'  => true,
		)
	);

	get_template_part(
		'template-parts/home/cta',
		null,
		array(
			'heading' => __( 'Start with the first phase', 'invergis' ),
			'text'    => __( 'A discovery engagement is short, priced up front, and ends with the estate mapped and the outcomes agreed. Tell us where you are.', 'invergis' ),
		)
	);

endwhile;

get_footer();
