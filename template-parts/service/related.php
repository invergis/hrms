<?php
/**
 * Other services, excluding the one being viewed.
 *
 * @package Invergis
 *
 * @var array $args service.
 */

defined( 'ABSPATH' ) || exit;

$invergis_current = isset( $args['service'] ) && $args['service'] ? $args['service']['slug'] : '';
$invergis_others  = array();

foreach ( invergis_get_services() as $invergis_service ) {
	if ( $invergis_service['slug'] !== $invergis_current ) {
		$invergis_others[] = $invergis_service;
	}
}

$invergis_others = array_slice( $invergis_others, 0, 3 );

if ( ! $invergis_others ) {
	return;
}
?>
<section class="section section--related section--services">
	<div class="section__grid" aria-hidden="true"></div>

	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow'    => __( 'Related', 'invergis' ),
				'heading'    => __( 'Explore related services', 'invergis' ),
				'link_label' => __( 'Explore Our Services', 'invergis' ),
				'link_url'   => invergis_services_url(),
				// The band is navy now, so the header has to be too.
				'invert'     => true,
			)
		);
		?>

		<div class="card-grid card-grid--services">
			<?php
			foreach ( $invergis_others as $invergis_index => $invergis_service ) {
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
