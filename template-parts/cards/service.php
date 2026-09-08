<?php
/**
 * Service card.
 *
 * The whole card is one link: a single anchor carries the accessible name and
 * its stretched pseudo-element covers the card, so image, icon, title, text and
 * arrow all activate the same target without nesting links inside each other.
 *
 * @package Invergis
 *
 * @var array $args service (normalized record), index.
 */

defined( 'ABSPATH' ) || exit;

$invergis_service = isset( $args['service'] ) ? $args['service'] : null;
$invergis_index   = isset( $args['index'] ) ? (int) $args['index'] : 0;

if ( ! $invergis_service ) {
	return;
}

$invergis_has_image = ! empty( $invergis_service['image_id'] );
?>
<article class="service-card<?php echo $invergis_has_image ? ' service-card--media' : ''; ?>" data-reveal data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 5 ) * 50 ); ?>">
	<?php if ( $invergis_has_image ) : ?>
		<span class="service-card__media" aria-hidden="true">
			<?php
			echo wp_get_attachment_image(
				(int) $invergis_service['image_id'],
				'invergis-card',
				false,
				array(
					'alt'      => '',
					'loading'  => 'lazy',
					'decoding' => 'async',
				)
			);
			?>
		</span>
	<?php endif; ?>

	<span class="service-card__icon" aria-hidden="true">
		<?php invergis_icon( $invergis_service['icon'], array( 'size' => 26 ) ); ?>
	</span>

	<h3 class="service-card__title">
		<a
			class="service-card__link"
			href="<?php echo esc_url( $invergis_service['url'] ); ?>"
			aria-label="<?php
				/* translators: %s: service name. */
				echo esc_attr( sprintf( __( 'Explore %s', 'invergis' ), $invergis_service['title'] ) );
			?>"
		><?php echo esc_html( $invergis_service['title'] ); ?></a>
	</h3>

	<p class="service-card__text"><?php echo esc_html( $invergis_service['excerpt'] ); ?></p>

	<span class="service-card__cta" aria-hidden="true">
		<?php esc_html_e( 'Explore', 'invergis' ); ?>
		<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
	</span>
</article>
