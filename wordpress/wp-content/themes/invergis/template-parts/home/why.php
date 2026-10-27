<?php
/**
 * Why organizations choose us.
 *
 * Two columns: the argument on the left, the six reasons beside it. The
 * reasons are numbered rather than bulleted, so the eye has an order to follow
 * through a block that is otherwise six equal statements.
 *
 * The copy defaults to the client-facing argument the Customizer holds. A
 * template that is addressing someone else passes its own eyebrow, heading,
 * paragraph and reasons — the careers page does, because a candidate reading
 * "shaped to how you need to buy" is being sold to rather than recruited.
 * The illustration is shared: it is the same company either way.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_reasons = isset( $args['reasons'] ) ? (array) $args['reasons'] : invergis_default_differentiators();

if ( ! $invergis_reasons ) {
	return;
}

$invergis_eyebrow = isset( $args['eyebrow'] ) ? (string) $args['eyebrow'] : __( 'Why Us', 'invergis' );

// A pipe in the heading marks where the accent colour takes over, so an editor
// controls the break rather than the theme guessing at a word count.
$invergis_heading = isset( $args['heading'] ) ? (string) $args['heading'] : (string) invergis_mod( 'why_heading' );
$invergis_parts   = array_map( 'trim', explode( '|', $invergis_heading, 2 ) );

$invergis_text  = isset( $args['text'] ) ? (string) $args['text'] : (string) invergis_mod( 'why_text' );
$invergis_image = (string) invergis_mod( 'why_image' );
?>
<section class="section section--why">
	<div class="container why-layout">
		<div class="why-layout__copy" data-reveal>
			<p class="section-header__eyebrow why-layout__eyebrow"><?php echo esc_html( $invergis_eyebrow ); ?></p>

			<h2 class="why-layout__heading">
				<?php echo esc_html( $invergis_parts[0] ); ?>
				<?php if ( isset( $invergis_parts[1] ) && '' !== $invergis_parts[1] ) : ?>
					<span class="why-layout__accent"><?php echo esc_html( $invergis_parts[1] ); ?></span>
				<?php endif; ?>
			</h2>

			<?php if ( $invergis_text ) : ?>
				<p class="why-layout__text"><?php echo esc_html( $invergis_text ); ?></p>
			<?php endif; ?>

			<?php if ( $invergis_image ) : ?>
				<figure class="why-layout__media">
					<img src="<?php echo esc_url( $invergis_image ); ?>" alt="" loading="lazy" decoding="async">
				</figure>
			<?php endif; ?>
		</div>

		<div class="card-grid card-grid--why">
			<?php foreach ( $invergis_reasons as $invergis_index => $invergis_reason ) : ?>
				<article class="reason-card" data-reveal data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 3 ) * 60 ); ?>">
					<p class="reason-card__index"><?php echo esc_html( str_pad( (string) ( $invergis_index + 1 ), 2, '0', STR_PAD_LEFT ) ); ?></p>

					<span class="reason-card__icon" aria-hidden="true">
						<?php invergis_icon( $invergis_reason['icon'], array( 'size' => 26 ) ); ?>
					</span>

					<h3 class="reason-card__title"><?php echo esc_html( $invergis_reason['title'] ); ?></h3>
					<p class="reason-card__text"><?php echo esc_html( $invergis_reason['text'] ); ?></p>
				</article>
			<?php endforeach; ?>
		</div>
	</div>
</section>
