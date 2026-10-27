<?php
/**
 * The industries archive.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

invergis_page_hero(
	array(
		'eyebrow'         => __( 'Industries', 'invergis' ),
		'title'           => __( 'Technology Solutions Built for Your Industry', 'invergis' ),
		'text'            => __( 'Sector context changes what good architecture looks like. We bring the patterns, constraints and regulatory realities of yours.', 'invergis' ),
		'secondary_label' => __( 'Explore Our Services', 'invergis' ),
		'secondary_url'   => invergis_services_url(),
	)
);

get_template_part(
	'template-parts/service/overview',
	null,
	array( 'overview' => invergis_mod( 'industries_overview' ) )
);
?>

<?php
// The same split panel the homepage uses, without its heading row: the hero a
// few hundred pixels above already carries the title and the introduction.
get_template_part( 'template-parts/home/industries', null, array( 'head' => false ) );
?>

<?php
// The closing argument, with its illustration, between the sector list and the
// ask — the same place the services archive and the careers page put it.
get_template_part( 'template-parts/home/why' );

get_template_part( 'template-parts/home/cta' );

get_footer();
