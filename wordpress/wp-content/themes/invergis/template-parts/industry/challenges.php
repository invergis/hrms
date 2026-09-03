<?php
/**
 * Industry challenges.
 *
 * @package Invergis
 *
 * @var array $args industry.
 */

defined( 'ABSPATH' ) || exit;

$invergis_industry = isset( $args['industry'] ) ? $args['industry'] : null;

if ( ! $invergis_industry || empty( $invergis_industry['challenges'] ) ) {
	return;
}
?>
<section class="section section--muted section--challenges">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Challenges', 'invergis' ),
				'heading' => __( 'What sector leaders are working against', 'invergis' ),
			)
		);
		?>

		<ul class="challenge-list">
			<?php foreach ( $invergis_industry['challenges'] as $invergis_index => $invergis_challenge ) : ?>
				<li class="challenge-list__item" data-reveal data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 3 ) * 50 ); ?>">
					<span class="challenge-list__index"><?php echo esc_html( str_pad( (string) ( $invergis_index + 1 ), 2, '0', STR_PAD_LEFT ) ); ?></span>
					<p><?php echo esc_html( $invergis_challenge ); ?></p>
				</li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
