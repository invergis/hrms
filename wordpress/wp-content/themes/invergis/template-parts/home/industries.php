<?php
/**
 * Homepage industries section.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_industries = invergis_get_industries();

if ( ! $invergis_industries ) {
	return;
}
?>
<section class="section section--industries" id="industries">
	<div class="section__grid" aria-hidden="true"></div>

	<div class="section__arcs section__arcs--left" aria-hidden="true">
		<svg viewBox="0 0 600 600" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
			<g stroke="#4FA3DB" stroke-opacity=".5">
				<circle cx="130" cy="470" r="150"/>
				<circle cx="130" cy="470" r="210"/>
				<circle cx="130" cy="470" r="272" stroke-opacity=".3"/>
				<circle cx="130" cy="470" r="336" stroke-opacity=".18"/>
			</g>
			<circle cx="130" cy="470" r="150" fill="#4FA3DB" fill-opacity=".05"/>
		</svg>
	</div>

	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow'    => __( 'Industries', 'invergis' ),
				'heading'    => invergis_mod( 'industries_heading', __( 'Technology Solutions Built for Your Industry', 'invergis' ) ),
				'text'       => __( 'Sector context changes what good architecture looks like. We bring the patterns, constraints and regulatory realities of yours.', 'invergis' ),
				'link_label' => __( 'All industries', 'invergis' ),
				'link_url'   => get_post_type_archive_link( 'industry' ) ? get_post_type_archive_link( 'industry' ) : home_url( '/industries/' ),
				'link_style' => 'outline',
				'layout'     => 'split',
				'invert'     => true,
			)
		);
		?>

		<div class="card-grid card-grid--industries">
			<?php
			foreach ( $invergis_industries as $invergis_index => $invergis_industry ) {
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
