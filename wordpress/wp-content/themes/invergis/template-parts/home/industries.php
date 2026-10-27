<?php
/**
 * Industries — a split panel: the sector list against an illustration.
 *
 * The list is the navigation: one row per industry, each a link to its page.
 * A row lights up on hover and on keyboard focus rather than one being marked
 * as selected, because nothing here is selected — every row is a way out.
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

$invergis_head  = isset( $args['head'] ) ? (bool) $args['head'] : true;
$invergis_image = (string) invergis_mod( 'industries_image' );
$invergis_all   = get_post_type_archive_link( 'industry' );
$invergis_all   = $invergis_all ? $invergis_all : home_url( '/industries/' );
?>
<section class="section section--industry-split" id="industries">
	<div class="container industry-split">
		<div class="industry-split__copy">
			<?php if ( $invergis_head ) : ?>
				<div class="industry-split__head" data-reveal>
					<h2 class="industry-split__title"><?php echo esc_html( invergis_mod( 'industries_display' ) ); ?></h2>

					<div class="industry-split__intro">
						<p class="industry-split__lead"><?php echo esc_html( invergis_mod( 'industries_heading' ) ); ?></p>
						<p class="industry-split__text"><?php esc_html_e( 'Sector context changes what good architecture looks like. We bring the patterns, constraints and regulatory realities of yours.', 'invergis' ); ?></p>
					</div>
				</div>
			<?php endif; ?>

			<ul class="industry-list" data-reveal>
				<?php foreach ( $invergis_industries as $invergis_industry ) : ?>
					<li class="industry-list__item">
						<a class="industry-row" href="<?php echo esc_url( $invergis_industry['url'] ); ?>">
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
	</div>

	<?php if ( $invergis_image ) : ?>
		<div class="industry-split__media" aria-hidden="true">
			<img src="<?php echo esc_url( $invergis_image ); ?>" alt="" loading="lazy" decoding="async">
		</div>
	<?php endif; ?>
</section>
