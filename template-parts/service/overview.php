<?php
/**
 * Service overview: the editor content plus the record's overview paragraph.
 *
 * @package Invergis
 *
 * @var array $args service.
 */

defined( 'ABSPATH' ) || exit;

$invergis_service = isset( $args['service'] ) ? $args['service'] : null;
$invergis_content = trim( wp_strip_all_tags( get_the_content() ) );
$invergis_overview = $invergis_service ? $invergis_service['overview'] : '';

if ( ! $invergis_content && ! $invergis_overview ) {
	return;
}
?>
<section class="section section--overview">
	<div class="container detail-intro">
		<div class="detail-intro__label" data-reveal>
			<p class="section-header__eyebrow"><?php esc_html_e( 'Overview', 'invergis' ); ?></p>
		</div>

		<div class="detail-intro__body entry-content" data-reveal>
			<?php if ( $invergis_overview ) : ?>
				<p class="detail-intro__lead"><?php echo esc_html( $invergis_overview ); ?></p>
			<?php endif; ?>

			<?php
			if ( $invergis_content ) {
				the_content();
			}
			?>
		</div>
	</div>
</section>
