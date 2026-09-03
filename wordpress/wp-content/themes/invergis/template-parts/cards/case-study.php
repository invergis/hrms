<?php
/**
 * Case study card. Expects to run inside the loop.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;
?>
<article id="case-<?php the_ID(); ?>" <?php post_class( 'insight-card insight-card--case' ); ?> data-reveal>
	<a class="insight-card__media" href="<?php the_permalink(); ?>" tabindex="-1" aria-hidden="true">
		<?php invergis_thumbnail( get_the_ID(), 'invergis-card', 'expertise' ); ?>
	</a>

	<div class="insight-card__body">
		<p class="insight-card__category"><?php esc_html_e( 'Case Study', 'invergis' ); ?></p>

		<h3 class="insight-card__title">
			<a href="<?php the_permalink(); ?>"><?php the_title(); ?></a>
		</h3>

		<p class="insight-card__excerpt"><?php echo esc_html( wp_trim_words( get_the_excerpt(), 24, '…' ) ); ?></p>
	</div>
</article>
