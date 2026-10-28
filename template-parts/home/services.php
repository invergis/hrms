<?php
/**
 * Homepage services grid — the primary route into the service pages.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_services = invergis_get_services();

if ( ! $invergis_services ) {
	return;
}
?>
<section class="section section--services" id="services">
	<div class="section__grid" aria-hidden="true"></div>

	<div class="section__arcs" aria-hidden="true">
		<svg viewBox="0 0 600 600" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
			<g stroke="#4FA3DB" stroke-opacity=".5">
				<circle cx="470" cy="130" r="150"/>
				<circle cx="470" cy="130" r="210"/>
				<circle cx="470" cy="130" r="272" stroke-opacity=".3"/>
				<circle cx="470" cy="130" r="336" stroke-opacity=".18"/>
			</g>
			<circle cx="470" cy="130" r="150" fill="#4FA3DB" fill-opacity=".05"/>
		</svg>
	</div>

	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow'    => __( 'What We Do', 'invergis' ),
				'heading'    => invergis_mod( 'services_heading' ),
				'text'       => __( 'Nine connected practices, delivered by one accountable team — from strategy through build, run and continuous improvement.', 'invergis' ),
				'link_label' => __( 'Explore Our Services', 'invergis' ),
				'link_url'   => invergis_services_url(),
				'link_style' => 'outline',
				'layout'     => 'split',
				'invert'     => true,
			)
		);
		?>

		<div class="card-grid card-grid--services">
			<?php
			foreach ( $invergis_services as $invergis_index => $invergis_service ) {
				get_template_part(
					'template-parts/cards/service',
					null,
					array(
						'service' => $invergis_service,
						'index'   => $invergis_index,
					)
				);
			}
			?>
		</div>
	</div>
</section>
