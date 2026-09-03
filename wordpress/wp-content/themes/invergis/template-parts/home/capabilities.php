<?php
/**
 * Dark digital capabilities section.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_capabilities = invergis_default_capabilities();
?>
<section class="section section--dark section--capabilities">
	<div class="section__grid" aria-hidden="true"></div>

	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Capabilities', 'invergis' ),
				'heading' => invergis_mod( 'capabilities_heading', __( "Technology Built for What's Next", 'invergis' ) ),
				'text'    => __( 'The engineering depth behind every engagement — applied where it changes the economics, not where it looks impressive.', 'invergis' ),
				'invert'  => true,
			)
		);
		?>

		<div class="card-grid card-grid--capabilities">
			<?php foreach ( $invergis_capabilities as $invergis_index => $invergis_capability ) : ?>
				<article class="capability-card" data-reveal data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 4 ) * 50 ); ?>">
					<span class="capability-card__icon"><?php invergis_icon( $invergis_capability['icon'], array( 'size' => 24 ) ); ?></span>
					<h3 class="capability-card__title"><?php echo esc_html( $invergis_capability['title'] ); ?></h3>
					<p class="capability-card__text"><?php echo esc_html( $invergis_capability['text'] ); ?></p>
				</article>
			<?php endforeach; ?>
		</div>
	</div>
</section>
