<?php
/**
 * Template Name: Work Culture
 * Template Post Type: page
 *
 * Work Culture on its own page, under Who We Are — the page a candidate is
 * sent before the job list, rather than a section they have to scroll past
 * the company narrative to find.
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

	$invergis_careers = get_page_by_path( 'careers' );
	$invergis_jobs    = $invergis_careers ? get_permalink( $invergis_careers ) : (string) get_post_type_archive_link( 'job' );

	invergis_page_hero(
		array(
			'eyebrow'         => __( 'Who We Are', 'invergis' ),
			'title'           => get_the_title() ? get_the_title() : __( 'Work Culture', 'invergis' ),
			'text'            => has_excerpt()
				? get_the_excerpt()
				: __( 'How the team actually operates — what we hold each other to, and what that means for the work you would be doing here.', 'invergis' ),
			'primary_label'   => __( 'See open positions', 'invergis' ),
			'primary_url'     => $invergis_jobs ? $invergis_jobs : home_url( '/careers/' ),
			'secondary_label' => invergis_cta_label(),
			'secondary_url'   => invergis_cta_url(),
		)
	);

	// The hero above already offers the jobs link.
	get_template_part( 'template-parts/about/culture', null, array( 'link' => false ) );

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
			'heading' => __( 'See where you would fit', 'invergis' ),
			'text'    => __( 'We hire engineers, architects and consultants who want their work in production rather than in a deck.', 'invergis' ),
			'primary_label' => __( 'View open positions', 'invergis' ),
			'primary_url'   => $invergis_jobs ? $invergis_jobs : home_url( '/careers/' ),
		)
	);

endwhile;

get_footer();
