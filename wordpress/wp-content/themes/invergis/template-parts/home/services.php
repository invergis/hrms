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

	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow'    => __( 'What We Do', 'invergis' ),
				'heading'    => invergis_mod( 'services_heading' ),
				'text'       => __( 'Ten connected practices, delivered by one accountable team — from strategy through build, run and continuous improvement.', 'invergis' ),
				'link_label' => __( 'Explore Our Services', 'invergis' ),
				'link_url'   => invergis_services_url(),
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
