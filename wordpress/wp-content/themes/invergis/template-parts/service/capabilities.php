<?php
/**
 * Service capabilities.
 *
 * Each capability carries the anchor id the mega menu links to, so a visitor
 * arriving from the menu lands on the exact capability they clicked.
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
?>
<section class="section section--muted section--capability-list" id="capabilities">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Capabilities', 'invergis' ),
				'heading' => __( 'What we deliver', 'invergis' ),
			)
		);
		?>

		<ul class="capability-list">
			<?php foreach ( $invergis_service['capabilities'] as $invergis_index => $invergis_capability ) : ?>
				<li
					class="capability-list__item"
					id="cap-<?php echo esc_attr( sanitize_title( $invergis_capability ) ); ?>"
					data-reveal
					data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 3 ) * 50 ); ?>"
				>
					<span class="capability-list__index"><?php echo esc_html( str_pad( (string) ( $invergis_index + 1 ), 2, '0', STR_PAD_LEFT ) ); ?></span>
					<span class="capability-list__name"><?php echo esc_html( $invergis_capability ); ?></span>
				</li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
