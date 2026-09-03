<?php
/**
 * Service card.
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
?>
<article class="service-card" data-reveal data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 3 ) * 60 ); ?>">
	<span class="service-card__icon"><?php invergis_icon( $invergis_service['icon'], array( 'size' => 26 ) ); ?></span>

	<h3 class="service-card__title">
		<a class="service-card__link" href="<?php echo esc_url( $invergis_service['url'] ); ?>">
			<?php echo esc_html( $invergis_service['title'] ); ?>
		</a>
	</h3>

	<p class="service-card__text"><?php echo esc_html( $invergis_service['excerpt'] ); ?></p>

	<span class="service-card__cta" aria-hidden="true">
		<?php esc_html_e( 'Explore', 'invergis' ); ?>
		<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
	</span>
</article>
