<?php
/**
 * The services explorer: one tab per record, each panel a summary beside the
 * capabilities that make it up.
 *
 * The grid above names every service; this goes a level deeper on one at a
 * time, so a visitor can read what a practice actually delivers without
 * leaving the page. Every panel is rendered server-side, and the inactive ones
 * carry `hidden` so the page paints in its final state rather than flashing the
 * whole set. A `noscript` rule releases them again when nothing can switch
 * tabs, which is the only case where hiding them would lose content.
 *
 * @package Invergis
 *
 * @var array $args records, type, eyebrow, heading, id.
 */

defined( 'ABSPATH' ) || exit;

$invergis_type    = isset( $args['type'] ) ? $args['type'] : 'service';
$invergis_records = isset( $args['records'] ) ? $args['records'] : invergis_get_services();

if ( count( $invergis_records ) < 2 ) {
	return;
}

$invergis_id      = isset( $args['id'] ) ? $args['id'] : 'service-stack';
$invergis_eyebrow = isset( $args['eyebrow'] ) ? $args['eyebrow'] : __( 'Our stack', 'invergis' );
$invergis_heading = isset( $args['heading'] ) ? $args['heading'] : __( 'Explore the practices', 'invergis' );
?>
<section class="section section--stack">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => $invergis_eyebrow,
				'heading' => $invergis_heading,
			)
		);
		?>

		<?php // Without scripting the tabs cannot switch, so the strip is dropped and every panel is shown instead. ?>
		<noscript>
			<style>
				.stack__tabs { display: none; }
				.stack__panel[hidden] { display: grid !important; }
			</style>
		</noscript>

		<div class="stack" data-stack>
			<div class="stack__tabs" role="tablist" aria-label="<?php esc_attr_e( 'Practices', 'invergis' ); ?>">
				<?php foreach ( $invergis_records as $invergis_index => $invergis_record ) : ?>
					<?php $invergis_first = ( 0 === $invergis_index ); ?>
					<button
						type="button"
						class="stack__tab<?php echo $invergis_first ? ' is-active' : ''; ?>"
						role="tab"
						id="<?php echo esc_attr( $invergis_id . '-tab-' . $invergis_record['slug'] ); ?>"
						aria-controls="<?php echo esc_attr( $invergis_id . '-panel-' . $invergis_record['slug'] ); ?>"
						aria-selected="<?php echo $invergis_first ? 'true' : 'false'; ?>"
						tabindex="<?php echo $invergis_first ? '0' : '-1'; ?>"
					><?php echo esc_html( $invergis_record['menu_title'] ); ?></button>
				<?php endforeach; ?>
			</div>

			<?php foreach ( $invergis_records as $invergis_index => $invergis_record ) : ?>
				<?php
				$invergis_first = ( 0 === $invergis_index );

				// Four is what the column holds before it starts to sprawl; the
				// service page carries the full list.
				$invergis_items = array_slice( $invergis_record['capabilities'], 0, 4 );

				$invergis_summary = $invergis_record['overview'] ? $invergis_record['overview'] : $invergis_record['excerpt'];
				?>
				<div
					class="stack__panel"
					role="tabpanel"
					id="<?php echo esc_attr( $invergis_id . '-panel-' . $invergis_record['slug'] ); ?>"
					aria-labelledby="<?php echo esc_attr( $invergis_id . '-tab-' . $invergis_record['slug'] ); ?>"
					tabindex="0"
					<?php echo $invergis_first ? '' : 'hidden'; ?>
				>
					<div class="stack__intro">
						<h3 class="stack__title"><?php echo esc_html( $invergis_record['tagline'] ? $invergis_record['tagline'] : $invergis_record['title'] ); ?></h3>

						<?php if ( $invergis_summary ) : ?>
							<p class="stack__text"><?php echo esc_html( wp_trim_words( $invergis_summary, 46, '…' ) ); ?></p>
						<?php endif; ?>

						<a class="stack__link" href="<?php echo esc_url( $invergis_record['url'] ); ?>">
							<?php esc_html_e( 'Learn more', 'invergis' ); ?>
							<span class="screen-reader-text"><?php echo esc_html( $invergis_record['title'] ); ?></span>
							<?php invergis_icon( 'arrow-up-right', array( 'size' => 14 ) ); ?>
						</a>
					</div>

					<?php if ( $invergis_items ) : ?>
						<ul class="stack__list">
							<?php foreach ( $invergis_items as $invergis_item ) : ?>
								<li class="stack__item">
									<span class="stack__mark" aria-hidden="true"><?php invergis_icon( $invergis_record['icon'], array( 'size' => 20 ) ); ?></span>
									<a class="stack__item-link" href="<?php echo esc_url( $invergis_record['url'] . '#cap-' . sanitize_title( $invergis_item ) ); ?>">
										<?php echo esc_html( $invergis_item ); ?>
									</a>
								</li>
							<?php endforeach; ?>
						</ul>
					<?php endif; ?>
				</div>
			<?php endforeach; ?>
		</div>
	</div>
</section>
