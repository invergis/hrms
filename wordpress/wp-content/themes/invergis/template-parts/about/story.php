<?php
/**
 * About Us: who we are, and the figures that make it concrete.
 *
 * The page's own editor content is rendered here too, so long-form copy or
 * Elementor blocks sit with the narrative rather than after every section.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_about = invergis_default_about();
$invergis_body  = trim( wp_strip_all_tags( get_the_content() ) );
$invergis_image = (string) invergis_mod( 'about_story_image' );
?>
<section class="section section--story" id="about">
	<div class="container">
		<div class="story">
			<div class="story__label" data-reveal>
				<p class="section-header__eyebrow"><?php esc_html_e( 'About Us', 'invergis' ); ?></p>
				<h2 class="story__heading"><?php echo esc_html( invergis_mod( 'about_heading' ) ); ?></h2>

				<?php if ( $invergis_image ) : ?>
					<figure class="story__media">
						<img src="<?php echo esc_url( $invergis_image ); ?>" alt="" loading="lazy" decoding="async">
					</figure>
				<?php endif; ?>
			</div>

			<div class="story__body entry-content" data-reveal>
				<?php foreach ( $invergis_about['story'] as $invergis_index => $invergis_paragraph ) : ?>
					<p<?php echo 0 === $invergis_index ? ' class="story__lead"' : ''; ?>><?php echo esc_html( $invergis_paragraph ); ?></p>
				<?php endforeach; ?>

				<?php
				if ( $invergis_body ) {
					the_content();
				}
				?>
			</div>
		</div>

		<?php if ( ! empty( $invergis_about['stats'] ) ) : ?>
			<dl class="stat-band">
				<?php foreach ( $invergis_about['stats'] as $invergis_index => $invergis_stat ) : ?>
					<div class="stat-band__item" data-reveal data-reveal-delay="<?php echo esc_attr( $invergis_index * 60 ); ?>">
						<dt class="stat-band__value"><?php echo esc_html( $invergis_stat['value'] ); ?></dt>
						<dd class="stat-band__label"><?php echo esc_html( $invergis_stat['label'] ); ?></dd>
					</div>
				<?php endforeach; ?>
			</dl>
		<?php endif; ?>
	</div>
</section>
