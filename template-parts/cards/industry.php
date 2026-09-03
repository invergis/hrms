<?php
/**
 * Industry card.
 *
 * @package Invergis
 *
 * @var array $args industry (normalized record), index.
 */

defined( 'ABSPATH' ) || exit;

$invergis_industry = isset( $args['industry'] ) ? $args['industry'] : null;
$invergis_index    = isset( $args['index'] ) ? (int) $args['index'] : 0;

if ( ! $invergis_industry ) {
	return;
}
?>
<article class="industry-card" data-reveal data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 4 ) * 50 ); ?>">
	<a class="industry-card__link" href="<?php echo esc_url( $invergis_industry['url'] ); ?>">
		<span class="industry-card__icon"><?php invergis_icon( $invergis_industry['icon'], array( 'size' => 24 ) ); ?></span>

		<h3 class="industry-card__title"><?php echo esc_html( $invergis_industry['title'] ); ?></h3>

		<p class="industry-card__text"><?php echo esc_html( $invergis_industry['tagline'] ); ?></p>

		<span class="industry-card__cta" aria-hidden="true">
			<?php invergis_icon( 'arrow-right', array( 'size' => 18 ) ); ?>
		</span>
	</a>
</article>
