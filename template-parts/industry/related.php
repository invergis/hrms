<?php
/**
 * Other industries.
 *
 * @package Invergis
 *
 * @var array $args industry.
 */

defined( 'ABSPATH' ) || exit;

$invergis_current = isset( $args['industry'] ) && $args['industry'] ? $args['industry']['slug'] : '';
$invergis_others  = array();

foreach ( invergis_get_industries() as $invergis_industry ) {
	if ( $invergis_industry['slug'] !== $invergis_current ) {
		$invergis_others[] = $invergis_industry;
	}
}

$invergis_others = array_slice( $invergis_others, 0, 4 );

if ( ! $invergis_others ) {
	return;
}
?>
<section class="section section--related section--industries">
	<div class="section__grid" aria-hidden="true"></div>

	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Related', 'invergis' ),
				'heading' => __( 'Other industries we serve', 'invergis' ),
				// The band is navy now, so the header has to be too.
				'invert'  => true,
			)
		);
		?>

		<div class="card-grid card-grid--industries">
			<?php
			foreach ( $invergis_others as $invergis_index => $invergis_industry ) {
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
