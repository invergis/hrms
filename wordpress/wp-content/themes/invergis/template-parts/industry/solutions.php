<?php
/**
 * Industry solutions.
 *
 * @package Invergis
 *
 * @var array $args industry.
 */

defined( 'ABSPATH' ) || exit;

$invergis_industry = isset( $args['industry'] ) ? $args['industry'] : null;

if ( ! $invergis_industry || empty( $invergis_industry['solutions'] ) ) {
	return;
}
?>
<section class="section section--solutions">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Solutions', 'invergis' ),
				'heading' => __( 'How we solve it', 'invergis' ),
			)
		);
		?>

		<div class="card-grid card-grid--benefits">
			<?php foreach ( $invergis_industry['solutions'] as $invergis_index => $invergis_solution ) : ?>
				<article
					class="solution-card"
					id="solution-<?php echo esc_attr( sanitize_title( $invergis_solution['title'] ) ); ?>"
					data-reveal
					data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 4 ) * 50 ); ?>"
				>
					<h3 class="solution-card__title"><?php echo esc_html( $invergis_solution['title'] ); ?></h3>
					<?php if ( ! empty( $invergis_solution['text'] ) ) : ?>
						<p class="solution-card__text"><?php echo esc_html( $invergis_solution['text'] ); ?></p>
					<?php endif; ?>
				</article>
			<?php endforeach; ?>
		</div>
	</div>
</section>
