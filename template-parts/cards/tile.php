<?php
/**
 * Shared card for services and industries.
 *
 * Both grids present the same thing — an icon, a name, a line of context and a
 * way in — so they are one component rather than two that drift apart. The card
 * is a single anchor: its stretched pseudo-element covers the whole tile, so
 * image, icon, title, text and arrow all activate the same target, and there
 * are no nested links to compete with it.
 *
 * @package Invergis
 *
 * @var array $args record (normalized), type ('service'|'industry'), index, stagger.
 */

defined( 'ABSPATH' ) || exit;

$invergis_record = isset( $args['record'] ) ? $args['record'] : null;

if ( ! $invergis_record ) {
	return;
}

$invergis_type    = isset( $args['type'] ) ? $args['type'] : 'service';
$invergis_index   = isset( $args['index'] ) ? (int) $args['index'] : 0;
$invergis_stagger = isset( $args['stagger'] ) ? max( 1, (int) $args['stagger'] ) : 5;
$invergis_variant = isset( $args['variant'] ) ? $args['variant'] : 'detail';

// Services lead with their summary; industries lead with their tagline.
$invergis_text = ( 'industry' === $invergis_type && ! empty( $invergis_record['tagline'] ) )
	? $invergis_record['tagline']
	: $invergis_record['excerpt'];

$invergis_has_image = ! empty( $invergis_record['image_id'] );

$invergis_classes = array( 'tile-card', $invergis_type . '-card', 'tile-card--' . sanitize_html_class( $invergis_variant ) );
if ( $invergis_has_image ) {
	$invergis_classes[] = 'tile-card--has-image';
}

$invergis_label = sprintf(
	/* translators: %s: service or industry name. */
	__( 'Explore %s', 'invergis' ),
	$invergis_record['title']
);
?>
<article
	class="<?php echo esc_attr( implode( ' ', $invergis_classes ) ); ?>"
	data-reveal
	data-reveal-delay="<?php echo esc_attr( ( $invergis_index % $invergis_stagger ) * 50 ); ?>"
>
	<?php if ( 'feature' === $invergis_variant ) : ?>
		<?php
		// Inside the mega menu the column is narrow, so the card carries the
		// short menu title; the link keeps the full name for screen readers.
		$invergis_feature_title = $invergis_record['menu_title'] ? $invergis_record['menu_title'] : $invergis_record['title'];
		?>

		<span class="tile-card__media" aria-hidden="true">
			<?php if ( $invergis_has_image ) : ?>
				<?php
				echo wp_get_attachment_image(
					(int) $invergis_record['image_id'],
					'invergis-card',
					false,
					array( 'alt' => '', 'loading' => 'lazy', 'decoding' => 'async' )
				);
				?>
			<?php else : ?>
				<span class="tile-card__fallback"><?php invergis_icon( $invergis_record['icon'], array( 'size' => 52 ) ); ?></span>
			<?php endif; ?>
		</span>

		<span class="tile-card__badge" aria-hidden="true">
			<?php invergis_icon( $invergis_record['icon'], array( 'size' => 20 ) ); ?>
		</span>

		<div class="tile-card__body">
			<h3 class="tile-card__title">
				<a
					class="tile-card__link"
					href="<?php echo esc_url( $invergis_record['url'] ); ?>"
					aria-label="<?php echo esc_attr( $invergis_label ); ?>"
				><?php echo esc_html( $invergis_feature_title ); ?></a>
			</h3>

			<?php if ( $invergis_text ) : ?>
				<p class="tile-card__text"><?php echo esc_html( wp_trim_words( $invergis_text, 16, '…' ) ); ?></p>
			<?php endif; ?>

			<span class="tile-card__cta" aria-hidden="true">
				<?php esc_html_e( 'Explore', 'invergis' ); ?>
				<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
			</span>
		</div>

	<?php elseif ( 'media' === $invergis_variant ) : ?>

		<span class="tile-card__media" aria-hidden="true">
			<?php if ( $invergis_has_image ) : ?>
				<?php
				echo wp_get_attachment_image(
					(int) $invergis_record['image_id'],
					'invergis-card',
					false,
					array(
						'alt'      => '',
						'loading'  => 'lazy',
						'decoding' => 'async',
					)
				);
				?>
			<?php else : ?>
				<?php // No artwork yet: a branded panel carrying the service mark, so the grid still reads as designed. ?>
				<span class="tile-card__fallback">
					<?php invergis_icon( $invergis_record['icon'], array( 'size' => 64 ) ); ?>
				</span>
			<?php endif; ?>
		</span>

		<div class="tile-card__label">
			<h3 class="tile-card__title">
				<a
					class="tile-card__link"
					href="<?php echo esc_url( $invergis_record['url'] ); ?>"
					aria-label="<?php echo esc_attr( $invergis_label ); ?>"
				><?php echo esc_html( $invergis_record['title'] ); ?></a>
			</h3>
		</div>

	<?php else : ?>

		<?php if ( $invergis_has_image ) : ?>
			<span class="tile-card__media" aria-hidden="true">
				<?php
				echo wp_get_attachment_image(
					(int) $invergis_record['image_id'],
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

		<span class="tile-card__icon" aria-hidden="true">
			<?php invergis_icon( $invergis_record['icon'], array( 'size' => 26 ) ); ?>
		</span>

		<h3 class="tile-card__title">
			<a
				class="tile-card__link"
				href="<?php echo esc_url( $invergis_record['url'] ); ?>"
				aria-label="<?php echo esc_attr( $invergis_label ); ?>"
			><?php echo esc_html( $invergis_record['title'] ); ?></a>
		</h3>

		<?php if ( $invergis_text ) : ?>
			<p class="tile-card__text"><?php echo esc_html( $invergis_text ); ?></p>
		<?php endif; ?>

		<span class="tile-card__cta" aria-hidden="true">
			<?php esc_html_e( 'Explore', 'invergis' ); ?>
			<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
		</span>

	<?php endif; ?>
</article>
