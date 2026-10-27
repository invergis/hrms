<?php
/**
 * Template Name: About
 * Template Post Type: page
 *
 * The About page: who we are, where we are going, and what we are held to.
 * How we work is two pages of its own under Who We Are, linked from here.
 * Each section is its own part so a client can reorder or drop one without
 * touching the others.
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
			'title'           => get_the_title() ? get_the_title() : __( 'About Us', 'invergis' ),
			'text'            => has_excerpt()
				? get_the_excerpt()
				: __( 'A technology consulting and digital solutions company built around delivery, not slideware.', 'invergis' ),
			'primary_label'   => invergis_cta_label(),
			'primary_url'     => invergis_cta_url(),
			'secondary_label' => __( 'Explore Our Services', 'invergis' ),
			'secondary_url'   => invergis_services_url(),
		)
	);

	get_template_part( 'template-parts/about/story' );
	get_template_part( 'template-parts/about/vision-mission' );
	get_template_part( 'template-parts/about/values' );

	// The same six reasons, and the same illustration, the homepage carries:
	// a visitor who reached About from the navigation rather than the home
	// page has not seen them, and this is where they ask why us.
	get_template_part( 'template-parts/home/why' );

	// Our Approach and Work Culture are pages of their own under Who We Are;
	// this points at them rather than repeating them.
	get_template_part( 'template-parts/about/more' );

	get_template_part( 'template-parts/home/industries' );

	get_template_part(
		'template-parts/home/cta',
		null,
		array(
			'heading' => __( 'Work with the team that stays for the outcome', 'invergis' ),
			'text'    => __( 'Tell us where you are and where you need to get to. We will bring the architecture, the engineering and the delivery discipline.', 'invergis' ),
		)
	);

endwhile;

get_footer();
