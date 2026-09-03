<?php
/**
 * Business benefits.
 *
 * @package Invergis
 *
 * @var array $args service.
 */

defined( 'ABSPATH' ) || exit;

$invergis_service = isset( $args['service'] ) ? $args['service'] : null;

if ( ! $invergis_service || empty( $invergis_service['benefits'] ) ) {
	return;
}
?>
<section class="section section--muted section--benefits">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Business Impact', 'invergis' ),
				'heading' => __( 'What changes for the business', 'invergis' ),
			)
		);
		?>

		<div class="card-grid card-grid--benefits">
			<?php foreach ( $invergis_service['benefits'] as $invergis_index => $invergis_benefit ) : ?>
				<article class="benefit-card" data-reveal data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 4 ) * 50 ); ?>">
					<span class="benefit-card__check"><?php invergis_icon( 'check', array( 'size' => 18 ) ); ?></span>
					<h3 class="benefit-card__title"><?php echo esc_html( $invergis_benefit['title'] ); ?></h3>
					<?php if ( ! empty( $invergis_benefit['text'] ) ) : ?>
						<p class="benefit-card__text"><?php echo esc_html( $invergis_benefit['text'] ); ?></p>
					<?php endif; ?>
				</article>
			<?php endforeach; ?>
		</div>
	</div>
</section>
