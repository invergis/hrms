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

// A featured image wins; otherwise the bundled illustration for this record
// stands in, and only a record the theme ships no artwork for falls back to
// the icon panel.
$invergis_has_image = ! empty( $invergis_record['image_id'] );
$invergis_artwork   = $invergis_has_image ? '' : invergis_record_artwork( $invergis_record );

$invergis_classes = array( 'tile-card', $invergis_type . '-card', 'tile-card--' . sanitize_html_class( $invergis_variant ) );
if ( $invergis_has_image || $invergis_artwork ) {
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
	<?php if ( 'overlay' === $invergis_variant ) : ?>

		<?php // The picture sits above the content area, not behind it. ?>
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
			<?php elseif ( $invergis_artwork ) : ?>
				<img src="<?php echo esc_url( $invergis_artwork ); ?>" alt="" loading="lazy" decoding="async" width="800" height="500">
			<?php else : ?>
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

			<?php // Not a second link: the title's anchor already covers the tile. ?>
			<span class="tile-card__more" aria-hidden="true">
				<?php esc_html_e( 'Learn more', 'invergis' ); ?>
				<?php invergis_icon( 'arrow-right', array( 'size' => 15 ) ); ?>
			</span>

			<span class="tile-card__go" aria-hidden="true">
				<?php invergis_icon( 'arrow-right', array( 'size' => 20 ) ); ?>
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
			<?php elseif ( $invergis_artwork ) : ?>
				<img src="<?php echo esc_url( $invergis_artwork ); ?>" alt="" loading="lazy" decoding="async" width="800" height="500">
			<?php else : ?>
				<?php // Nothing to show: a branded panel carrying the record's mark, so the grid still reads as designed. ?>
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

			<?php
			/*
			 * The affordance that says the card goes somewhere, not a second
			 * link: the title's anchor already covers the whole tile through
			 * its stretched pseudo-element, so a real anchor here would be
			 * unreachable under it and would read as a duplicate link to a
			 * screen reader.
			 */
			?>
			<span class="tile-card__more" aria-hidden="true">
				<?php esc_html_e( 'Learn more', 'invergis' ); ?>
				<?php invergis_icon( 'arrow-right', array( 'size' => 15 ) ); ?>
			</span>
		</div>

	<?php else : ?>

		<?php if ( $invergis_has_image || $invergis_artwork ) : ?>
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
					<img src="<?php echo esc_url( $invergis_artwork ); ?>" alt="" loading="lazy" decoding="async" width="800" height="500">
				<?php endif; ?>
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
