<?php
/**
 * The gap between what teams run into today and what the work actually takes.
 *
 * Two columns read as one argument, so the rows are paired rather than being
 * two independent lists: row one on the left is answered by row one on the
 * right. A single `contrast` field of "today | what it takes" pairs keeps the
 * two halves together, and each item carries its grid row, so the pair stays
 * level however far either line wraps. The markup stays two lists because that
 * is what each column is; the shared grid is a presentation concern.
 *
 * @package Invergis
 *
 * @var array $args record, heading, eyebrow, gap_label.
 */

defined( 'ABSPATH' ) || exit;

$invergis_record = isset( $args['record'] ) ? $args['record'] : null;

if ( ! $invergis_record || empty( $invergis_record['contrast'] ) ) {
	return;
}

// Only rows carrying both halves belong here: one side alone breaks the pairing
// the section exists to show.
$invergis_rows = array();

foreach ( $invergis_record['contrast'] as $invergis_row ) {
	if ( ! empty( $invergis_row['title'] ) && ! empty( $invergis_row['text'] ) ) {
		$invergis_rows[] = $invergis_row;
	}
}

if ( ! $invergis_rows ) {
	return;
}

$invergis_eyebrow = isset( $args['eyebrow'] ) ? $args['eyebrow'] : __( 'The gap', 'invergis' );

$invergis_heading = isset( $args['heading'] )
	? $args['heading']
	: sprintf(
		/* translators: %s: service name. */
		__( 'Why %s takes more than tooling', 'invergis' ),
		$invergis_record['title']
	);

$invergis_gap_label = isset( $args['gap_label'] ) ? $args['gap_label'] : __( 'The delivery gap', 'invergis' );
?>
<section class="section section--muted section--contrast">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => $invergis_eyebrow,
				'heading' => $invergis_heading,
				'align'   => 'center',
			)
		);
		?>

		<?php // The rift spans the label row plus one row per pair; `-1` cannot reach implicit rows. ?>
		<div class="contrast" style="--contrast-span: <?php echo esc_attr( (string) ( count( $invergis_rows ) + 1 ) ); ?>">
			<div class="contrast__column contrast__column--today">
				<h3 class="contrast__label"><?php esc_html_e( 'Where teams are today', 'invergis' ); ?></h3>

				<ul class="contrast__list">
					<?php foreach ( $invergis_rows as $invergis_index => $invergis_row ) : ?>
						<li
							class="contrast__item"
							style="--contrast-row: <?php echo esc_attr( (string) ( $invergis_index + 2 ) ); ?>"
							data-reveal
							data-reveal-delay="<?php echo esc_attr( $invergis_index * 60 ); ?>"
						>
							<span class="contrast__mark" aria-hidden="true"><?php invergis_icon( 'alert', array( 'size' => 18 ) ); ?></span>
							<span class="contrast__text"><?php echo esc_html( $invergis_row['title'] ); ?></span>
						</li>
					<?php endforeach; ?>
				</ul>
			</div>

			<?php // Decorative: the argument is carried entirely by the two lists. ?>
			<div class="contrast__gap" aria-hidden="true">
				<span class="contrast__arrows">
					<?php invergis_icon( 'arrow-right', array( 'size' => 18 ) ); ?>
					<?php invergis_icon( 'arrow-right', array( 'size' => 18 ) ); ?>
					<?php invergis_icon( 'arrow-right', array( 'size' => 18 ) ); ?>
				</span>

				<span class="contrast__gap-label"><?php echo esc_html( $invergis_gap_label ); ?></span>

				<svg class="contrast__rift" viewBox="0 0 120 320" fill="none" preserveAspectRatio="none" focusable="false">
					<g stroke="currentColor" stroke-opacity=".45">
						<path d="M52 0v54L30 96v52l14 40v132"/>
						<path d="M60 0v62l-40 46v46l20 44v122"/>
						<path d="M68 0v54l22 42v52l-14 40v132"/>
						<path d="M60 0v62l40 46v46l-20 44v122"/>
					</g>
				</svg>
			</div>

			<div class="contrast__column contrast__column--needed">
				<h3 class="contrast__label"><?php esc_html_e( 'What it actually takes', 'invergis' ); ?></h3>

				<ul class="contrast__list">
					<?php foreach ( $invergis_rows as $invergis_index => $invergis_row ) : ?>
						<li
							class="contrast__item"
							style="--contrast-row: <?php echo esc_attr( (string) ( $invergis_index + 2 ) ); ?>"
							data-reveal
							data-reveal-delay="<?php echo esc_attr( $invergis_index * 60 ); ?>"
						>
							<span class="contrast__mark" aria-hidden="true"><?php invergis_icon( 'check', array( 'size' => 18 ) ); ?></span>
							<span class="contrast__text"><?php echo esc_html( $invergis_row['text'] ); ?></span>
						</li>
					<?php endforeach; ?>
				</ul>
			</div>
		</div>
	</div>
</section>
