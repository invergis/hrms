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
/*
 * The same class the homepage block uses, so the archive's cards get the same
 * navy treatment rather than a second copy of it — the grid overlay with it,
 * so the band has the depth the homepage one does.
 */
?>
<section class="section section--industries">
	<div class="section__grid" aria-hidden="true"></div>

	<div class="container">
		<div class="card-grid card-grid--industries">
			<?php
			foreach ( invergis_get_industries() as $invergis_index => $invergis_industry ) {
				get_template_part(
					'template-parts/cards/industry',
					null,
					array(
						'industry' => $invergis_industry,
						'index'    => $invergis_index,
					)
				);
			}
			?>
		</div>
	</div>
</section>

<?php
// The closing argument, with its illustration, between the navy cards and the
// ask — the same place the services archive and the careers page put it.
get_template_part( 'template-parts/home/why' );

get_template_part( 'template-parts/home/cta' );

get_footer();
