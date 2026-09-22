<?php
/**
 * A single service page.
 *
 * Every section reads from the normalized service record, so the same template
 * serves all ten services and any new one an administrator adds.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();

	$invergis_service = invergis_current_record();

	if ( invergis_page_built_with_elementor( get_the_ID() ) ) {
		the_content();
		get_footer();
		return;
	}

	invergis_page_hero(
		array(
			'eyebrow'         => __( 'What We Do', 'invergis' ),
			'title'           => get_the_title(),
			'text'            => $invergis_service ? $invergis_service['tagline'] : get_the_excerpt(),
			'secondary_label' => __( 'Explore Our Services', 'invergis' ),
			'secondary_url'   => invergis_services_url(),
		)
	);

	get_template_part( 'template-parts/service/overview', null, array( 'service' => $invergis_service ) );
	get_template_part( 'template-parts/service/contrast', null, array( 'record' => $invergis_service ) );
	get_template_part( 'template-parts/service/capabilities', null, array( 'service' => $invergis_service ) );
	get_template_part( 'template-parts/service/technology', null, array( 'service' => $invergis_service ) );
	get_template_part( 'template-parts/service/approach' );
	get_template_part( 'template-parts/service/benefits', null, array( 'service' => $invergis_service ) );
	get_template_part( 'template-parts/service/industries', null, array( 'service' => $invergis_service ) );
	get_template_part( 'template-parts/service/case-studies', null, array( 'service' => $invergis_service ) );
	get_template_part( 'template-parts/service/related', null, array( 'service' => $invergis_service ) );

	get_template_part(
		'template-parts/home/cta',
		null,
		array(
			'heading' => sprintf(
				/* translators: %s: service name. */
				__( 'Let’s talk about %s', 'invergis' ),
				get_the_title()
			),
			'text'    => __( 'Bring us the constraint you are working around. We will come back with an architecture, a sequence and a first ninety days.', 'invergis' ),
		)
	);

endwhile;

get_footer();
