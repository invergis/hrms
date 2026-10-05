<?php
/**
 * Insight card. Expects to run inside the loop.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_terms = get_the_terms( get_the_ID(), 'insight_category' );
?>
<article id="insight-<?php the_ID(); ?>" <?php post_class( 'insight-card' ); ?> data-reveal>
	<a class="insight-card__media" href="<?php the_permalink(); ?>" tabindex="-1" aria-hidden="true">
		<?php invergis_thumbnail( get_the_ID(), 'invergis-card', 'ai' ); ?>
	</a>

	<div class="insight-card__body">
		<?php if ( $invergis_terms && ! is_wp_error( $invergis_terms ) ) : ?>
			<p class="insight-card__category"><?php echo esc_html( $invergis_terms[0]->name ); ?></p>
		<?php endif; ?>

		<h3 class="insight-card__title">
			<a href="<?php the_permalink(); ?>"><?php the_title(); ?></a>
		</h3>

		<p class="insight-card__excerpt"><?php echo esc_html( wp_trim_words( get_the_excerpt(), 22, '…' ) ); ?></p>

		<p class="insight-card__meta">
			<time datetime="<?php echo esc_attr( get_the_date( DATE_W3C ) ); ?>"><?php echo esc_html( get_the_date() ); ?></time>
			<span><?php echo esc_html( invergis_reading_time( get_the_ID() ) ); ?></span>
		</p>

		<p class="insight-card__more">
			<a href="<?php the_permalink(); ?>" tabindex="-1">
				<?php esc_html_e( 'Read Article', 'invergis' ); ?>
				<?php invergis_icon( 'arrow-right', array( 'size' => 15 ) ); ?>
			</a>
		</p>
	</div>
</article>
