<?php
/**
 * Our Vision and Our Mission, set against each other.
 *
 * They are one section rather than two because they only mean anything as a
 * pair: where we are going, and what we do to get there.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_about = invergis_default_about();
$invergis_image = (string) invergis_mod( 'about_purpose_image' );

$invergis_panels = array(
	array(
		'id'        => 'vision',
		'eyebrow'   => __( 'Our Vision', 'invergis' ),
		'icon'      => 'innovation',
		'statement' => $invergis_about['vision']['statement'],
		'text'      => $invergis_about['vision']['text'],
	),
	array(
		'id'        => 'mission',
		'eyebrow'   => __( 'Our Mission', 'invergis' ),
		'icon'      => 'transform',
		'statement' => $invergis_about['mission']['statement'],
		'text'      => $invergis_about['mission']['text'],
	),
);
?>
<section class="section section--dark section--purpose">
	<div class="container">
		<div class="purpose">
			<?php foreach ( $invergis_panels as $invergis_index => $invergis_panel ) : ?>
				<article
					class="purpose__panel purpose__panel--<?php echo esc_attr( $invergis_panel['id'] ); ?>"
					id="<?php echo esc_attr( $invergis_panel['id'] ); ?>"
					data-reveal
					data-reveal-delay="<?php echo esc_attr( $invergis_index * 80 ); ?>"
				>
					<span class="purpose__icon" aria-hidden="true"><?php invergis_icon( $invergis_panel['icon'], array( 'size' => 26 ) ); ?></span>
					<h2 class="purpose__eyebrow"><?php echo esc_html( $invergis_panel['eyebrow'] ); ?></h2>
					<p class="purpose__statement"><?php echo esc_html( $invergis_panel['statement'] ); ?></p>
					<p class="purpose__text"><?php echo esc_html( $invergis_panel['text'] ); ?></p>
				</article>
			<?php endforeach; ?>
		</div>

		<?php if ( $invergis_image ) : ?>
			<?php // Under the pair and spanning it, because it is one span carrying both. ?>
			<figure class="purpose__media" data-reveal>
				<img src="<?php echo esc_url( $invergis_image ); ?>" alt="" loading="lazy" decoding="async">
			</figure>
		<?php endif; ?>
	</div>
</section>
