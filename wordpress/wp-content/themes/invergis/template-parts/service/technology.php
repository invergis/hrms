<?php
/**
 * Technology areas for a service or industry record.
 *
 * @package Invergis
 *
 * @var array $args service.
 */

defined( 'ABSPATH' ) || exit;

$invergis_service = isset( $args['service'] ) ? $args['service'] : null;

if ( ! $invergis_service || empty( $invergis_service['tech'] ) ) {
	return;
}
?>
<section class="section section--dark section--technology">
	<div class="section__grid" aria-hidden="true"></div>

	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Technology', 'invergis' ),
				'heading' => __( 'Technology areas', 'invergis' ),
				'text'    => __( 'The platforms and practices we work in day to day.', 'invergis' ),
				'invert'  => true,
			)
		);
		?>

		<ul class="tech-list" data-reveal>
			<?php foreach ( $invergis_service['tech'] as $invergis_tech ) : ?>
				<li class="tech-list__item"><?php echo esc_html( $invergis_tech ); ?></li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
