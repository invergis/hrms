<?php
/**
 * Industries served, shown on service pages.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_industries = invergis_get_industries();

if ( ! $invergis_industries ) {
	return;
}
?>
<section class="section section--industries">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow'    => __( 'Industries', 'invergis' ),
				'heading'    => __( 'Industries we serve', 'invergis' ),
				'link_label' => __( 'All industries', 'invergis' ),
				'link_url'   => get_post_type_archive_link( 'industry' ),
			)
		);
		?>

		<ul class="pill-list" data-reveal>
			<?php foreach ( $invergis_industries as $invergis_industry ) : ?>
				<li>
					<a class="pill" href="<?php echo esc_url( $invergis_industry['url'] ); ?>">
						<?php invergis_icon( $invergis_industry['icon'], array( 'size' => 18 ) ); ?>
						<span><?php echo esc_html( $invergis_industry['title'] ); ?></span>
					</a>
				</li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
