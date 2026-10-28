<?php
/**
 * Industries — the sector list against the selected sector's image.
 *
 * Every industry's image is in the markup from the start, stacked, with one
 * shown. Moving to a row shows that sector's image. They are all present
 * rather than fetched on selection, so switching is immediate and a slow
 * connection cannot leave the panel empty mid-interaction.
 *
 * Each row is a link to the industry. The first activation selects, a second
 * on the same row follows the link — so a pointer that is already hovering a
 * row navigates on the first click, and a touch that cannot hover gets one tap
 * to look and one to go. With no JavaScript the rows are plain links and the
 * first image stands.
 *
 * @package Invergis
 *
 * @var array $args head (whether to print the heading row; a page whose hero
 *                  already carries the title passes false).
 */

defined( 'ABSPATH' ) || exit;

$invergis_industries = invergis_get_industries();

if ( ! $invergis_industries ) {
	return;
}

$invergis_head     = isset( $args['head'] ) ? (bool) $args['head'] : true;
$invergis_fallback = (string) invergis_mod( 'industries_image' );
$invergis_all      = get_post_type_archive_link( 'industry' );
$invergis_all      = $invergis_all ? $invergis_all : home_url( '/industries/' );

// Resolve every image up front: the row needs to know whether it has one
// before it is printed, and the media stack needs the same list in the same
// order. A sector with no image of its own falls back to the panel's.
$invergis_images = array();

foreach ( $invergis_industries as $invergis_index => $invergis_industry ) {
	$invergis_image = invergis_record_image( $invergis_industry );

	$invergis_images[ $invergis_index ] = $invergis_image ? $invergis_image : $invergis_fallback;
}

$invergis_has_images = (bool) array_filter( $invergis_images );

if ( $invergis_has_images ) {
	wp_enqueue_script( 'invergis-industries' );
}
?>
<section class="section section--industry-split" id="industries">
	<div class="container industry-split<?php echo $invergis_head ? '' : ' industry-split--headless'; ?>">
		<?php if ( $invergis_head ) : ?>
			<div class="industry-split__head" data-reveal>
				<h2 class="industry-split__title"><?php echo esc_html( invergis_mod( 'industries_display' ) ); ?></h2>

				<div class="industry-split__intro">
					<p class="industry-split__lead"><?php echo esc_html( invergis_mod( 'industries_heading' ) ); ?></p>
					<p class="industry-split__text"><?php esc_html_e( 'Sector context changes what good architecture looks like. We bring the patterns, constraints and regulatory realities of yours.', 'invergis' ); ?></p>
				</div>
			</div>
		<?php endif; ?>

		<div class="industry-split__main">
			<ul class="industry-list" data-industry-list data-reveal>
				<?php foreach ( $invergis_industries as $invergis_index => $invergis_industry ) : ?>
					<li class="industry-list__item">
						<a
							class="industry-row<?php echo 0 === $invergis_index ? ' is-current' : ''; ?>"
							href="<?php echo esc_url( $invergis_industry['url'] ); ?>"
							data-industry-row="<?php echo esc_attr( $invergis_index ); ?>"
						>
							<span class="industry-row__icon" aria-hidden="true"><?php invergis_icon( $invergis_industry['icon'], array( 'size' => 24 ) ); ?></span>
							<span class="industry-row__label"><?php echo esc_html( $invergis_industry['title'] ); ?></span>
							<span class="industry-row__go" aria-hidden="true"><?php invergis_icon( 'arrow-right', array( 'size' => 18 ) ); ?></span>
						</a>
					</li>
				<?php endforeach; ?>
			</ul>

			<?php if ( $invergis_head ) : ?>
				<p class="industry-split__more">
					<?php invergis_button( __( 'All industries', 'invergis' ), $invergis_all, array( 'style' => 'link' ) ); ?>
				</p>
			<?php endif; ?>
		</div>

		<?php if ( $invergis_has_images ) : ?>
			<div class="industry-split__media" aria-hidden="true">
				<?php foreach ( $invergis_images as $invergis_index => $invergis_image ) : ?>
					<?php if ( ! $invergis_image ) { continue; } ?>
					<img
						class="industry-split__shot<?php echo 0 === $invergis_index ? ' is-current' : ''; ?>"
						src="<?php echo esc_url( $invergis_image ); ?>"
						alt=""
						data-industry-shot="<?php echo esc_attr( $invergis_index ); ?>"
						<?php echo 0 === $invergis_index ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'; ?>
						decoding="async"
					>
				<?php endforeach; ?>
			</div>
		<?php endif; ?>
	</div>
</section>
