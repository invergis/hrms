<?php
/**
 * The Overview section: a label set against an introduction.
 *
 * Shared by service pages, industry pages and the two archive landing pages, so
 * the introduction reads the same wherever it appears. Detail pages pass their
 * record and the editor's own content is appended; the archives pass their copy
 * directly.
 *
 * @package Invergis
 *
 * @var array $args service|record (normalized), overview (explicit copy),
 *                  eyebrow, content (whether to append the editor's content).
 */

defined( 'ABSPATH' ) || exit;

$invergis_record = isset( $args['service'] ) ? $args['service'] : ( isset( $args['record'] ) ? $args['record'] : null );

$invergis_overview = isset( $args['overview'] )
	? $args['overview']
	: ( $invergis_record ? $invergis_record['overview'] : '' );

// Archives have no post in the loop, so they never append editor content.
$invergis_use_content = isset( $args['content'] ) ? (bool) $args['content'] : ! isset( $args['overview'] );
$invergis_content     = $invergis_use_content ? trim( wp_strip_all_tags( get_the_content() ) ) : '';

/**
 * Flatten copy so two renderings of the same sentence compare equal.
 *
 * @param string $text Raw text or HTML.
 * @return string
 */
$invergis_flatten = static function ( $text ) {
	$text = wp_strip_all_tags( (string) $text );
	$text = html_entity_decode( $text, ENT_QUOTES, 'UTF-8' );

	return trim( preg_replace( '/\s+/u', ' ', $text ) );
};

// The importer seeds the overview into the page body as well, so a page nobody
// has edited would print the same paragraph twice — once styled, once as
// content. Append the body only when it actually says something else.
if ( $invergis_content && $invergis_overview
	&& $invergis_flatten( $invergis_content ) === $invergis_flatten( $invergis_overview ) ) {
	$invergis_content = '';
}

if ( ! $invergis_content && ! $invergis_overview ) {
	return;
}

$invergis_eyebrow = isset( $args['eyebrow'] ) ? $args['eyebrow'] : __( 'Overview', 'invergis' );
?>
<section class="section section--overview">
	<div class="container detail-intro">
		<div class="detail-intro__label" data-reveal>
			<p class="section-header__eyebrow"><?php echo esc_html( $invergis_eyebrow ); ?></p>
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
