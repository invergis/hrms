<?php
/**
 * A single industry page.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();

	$invergis_industry = invergis_current_record();

	if ( invergis_page_built_with_elementor( get_the_ID() ) ) {
		the_content();
		get_footer();
		return;
	}

	invergis_page_hero(
		array(
			'eyebrow'         => __( 'Industries', 'invergis' ),
			'title'           => get_the_title(),
			'text'            => $invergis_industry ? $invergis_industry['tagline'] : get_the_excerpt(),
			'secondary_label' => __( 'Explore Our Services', 'invergis' ),
			'secondary_url'   => invergis_services_url(),
		)
	);

	get_template_part( 'template-parts/service/overview', null, array( 'service' => $invergis_industry ) );
	get_template_part( 'template-parts/industry/challenges', null, array( 'industry' => $invergis_industry ) );
	get_template_part( 'template-parts/industry/solutions', null, array( 'industry' => $invergis_industry ) );
	get_template_part( 'template-parts/service/technology', null, array( 'service' => $invergis_industry ) );
	get_template_part( 'template-parts/industry/use-cases', null, array( 'industry' => $invergis_industry ) );
	get_template_part( 'template-parts/industry/benefits' );
	get_template_part( 'template-parts/industry/related', null, array( 'industry' => $invergis_industry ) );

	get_template_part(
		'template-parts/home/cta',
		null,
		array(
			'heading' => sprintf(
				/* translators: %s: industry name. */
				__( 'Technology for %s, delivered', 'invergis' ),
				get_the_title()
			),
			'text'    => __( 'Tell us the outcome you are accountable for. We will bring the sector context and the engineering to reach it.', 'invergis' ),
		)
	);

endwhile;

get_footer();
