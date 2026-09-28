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
				<?php
				// A capability with a page of its own becomes a link to it; one
				// without stays the plain row it has always been, so the list
				// never points at a page that does not exist.
				$invergis_cap_post = invergis_capability_post( $invergis_service['slug'], $invergis_capability );
				$invergis_cap_url  = $invergis_cap_post ? get_permalink( $invergis_cap_post ) : '';
				?>
				<li
					class="capability-list__item<?php echo $invergis_cap_url ? ' capability-list__item--linked' : ''; ?>"
					id="cap-<?php echo esc_attr( sanitize_title( $invergis_capability ) ); ?>"
					data-reveal
					data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 3 ) * 50 ); ?>"
				>
					<?php if ( $invergis_cap_url ) : ?>
						<a class="capability-list__link" href="<?php echo esc_url( $invergis_cap_url ); ?>">
							<span class="capability-list__index"><?php echo esc_html( str_pad( (string) ( $invergis_index + 1 ), 2, '0', STR_PAD_LEFT ) ); ?></span>
							<span class="capability-list__name"><?php echo esc_html( $invergis_capability ); ?></span>
							<?php invergis_icon( 'arrow-up-right', array( 'size' => 16, 'class' => 'capability-list__arrow' ) ); ?>
						</a>
					<?php else : ?>
						<span class="capability-list__index"><?php echo esc_html( str_pad( (string) ( $invergis_index + 1 ), 2, '0', STR_PAD_LEFT ) ); ?></span>
						<span class="capability-list__name"><?php echo esc_html( $invergis_capability ); ?></span>
					<?php endif; ?>
				</li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
