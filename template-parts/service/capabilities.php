<?php
/**
 * Service capabilities, as cards.
 *
 * Each card is the way into that capability's own page: an icon, its number,
 * its name and the line that says what it is for. A capability with no page
 * written for it keeps its anchor id and renders as a card without a link, so
 * the grid never points at something that does not exist — and the anchor the
 * mega menu used before these pages existed still works.
 *
 * @package Invergis
 *
 * @var array $args service.
 */

defined( 'ABSPATH' ) || exit;

$invergis_service = isset( $args['service'] ) ? $args['service'] : null;

if ( ! $invergis_service || ! $invergis_service['capabilities'] ) {
	return;
}

/*
 * Four cards a row, and whatever is left over closes the grid rather than
 * trailing off to the left: three stretch to fill the width, one or two centre.
 * Services carry between seven and eleven capabilities, so every remainder
 * happens somewhere on the site.
 */
$invergis_tail = count( $invergis_service['capabilities'] ) % 4;
?>
<section class="section section--capability-list" id="capabilities">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Capabilities', 'invergis' ),
				'heading' => __( 'What we deliver', 'invergis' ),
				'text'    => __( 'We combine technology, people and process to help you build, modernize and scale your business for what’s next.', 'invergis' ),
			)
		);
		?>

		<ul class="cap-grid<?php echo $invergis_tail ? ' cap-grid--tail-' . (int) $invergis_tail : ''; ?>">
			<?php foreach ( $invergis_service['capabilities'] as $invergis_index => $invergis_capability ) : ?>
				<?php
				$invergis_cap_post   = invergis_capability_post( $invergis_service['slug'], $invergis_capability );
				$invergis_cap_detail = invergis_capability_detail( $invergis_service['slug'], $invergis_capability );
				$invergis_cap_url    = $invergis_cap_post ? get_permalink( $invergis_cap_post ) : '';

				/*
				 * The summary comes from the content layer first. Seeding never
				 * rewrites a post that already exists, so an edited line would
				 * otherwise never reach a site that was seeded on an earlier
				 * release; the stored excerpt is the fallback for a capability
				 * with no detail written for it.
				 */
				$invergis_cap_text = '';
				if ( $invergis_cap_detail && ! empty( $invergis_cap_detail['summary'] ) ) {
					$invergis_cap_text = $invergis_cap_detail['summary'];
				} elseif ( $invergis_cap_post ) {
					$invergis_cap_text = trim( (string) $invergis_cap_post->post_excerpt );
				}

				$invergis_cap_icon = invergis_capability_icon(
					$invergis_capability,
					$invergis_service['icon'],
					$invergis_service['slug']
				);

				// Seven accents, cycled, so neighbouring cards never share one.
				$invergis_accent = ( $invergis_index % 7 ) + 1;

				$invergis_tag = $invergis_cap_url ? 'a' : 'div';

				$invergis_classes = array(
					'cap-card',
					'cap-card--accent-' . $invergis_accent,
				);

				// The first card carries the raised state, so the grid shows
				// what a card looks like when you reach it.
				if ( 0 === $invergis_index ) {
					$invergis_classes[] = 'cap-card--active';
				}
				?>
				<li
					class="<?php echo esc_attr( implode( ' ', $invergis_classes ) ); ?>"
					id="cap-<?php echo esc_attr( sanitize_title( $invergis_capability ) ); ?>"
					data-reveal
					data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 4 ) * 60 ); ?>"
				>
					<<?php echo esc_attr( $invergis_tag ); ?>
						class="cap-card__inner"
						<?php echo $invergis_cap_url ? 'href="' . esc_url( $invergis_cap_url ) . '"' : ''; ?>
					>
						<span class="cap-card__icon" aria-hidden="true">
							<?php invergis_icon( $invergis_cap_icon, array( 'size' => 34 ) ); ?>
						</span>

						<span class="cap-card__body">
							<span class="cap-card__index"><?php echo esc_html( str_pad( (string) ( $invergis_index + 1 ), 2, '0', STR_PAD_LEFT ) ); ?></span>
							<span class="cap-card__name"><?php echo esc_html( $invergis_capability ); ?></span>

							<?php if ( $invergis_cap_text ) : ?>
								<span class="cap-card__text"><?php echo esc_html( $invergis_cap_text ); ?></span>
							<?php endif; ?>
						</span>

						<?php if ( $invergis_cap_url ) : ?>
							<span class="cap-card__go" aria-hidden="true">
								<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
							</span>
						<?php endif; ?>
					</<?php echo esc_attr( $invergis_tag ); ?>>
				</li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
