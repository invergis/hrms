<?php
/**
 * Insights archive, also used for insight taxonomy terms.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

$invergis_term = ( is_tax() ) ? get_queried_object() : null;

invergis_page_hero(
	array(
		'eyebrow'       => __( 'Insights', 'invergis' ),
		'title'         => $invergis_term ? $invergis_term->name : __( 'Insights & Perspectives', 'invergis' ),
		'text'          => $invergis_term
			? wp_strip_all_tags( (string) term_description( $invergis_term ) )
			: __( 'Research, engineering practice and market perspective from the teams delivering the work.', 'invergis' ),
		'primary_label' => '',
	)
);

$invergis_categories = get_terms(
	array(
		'taxonomy'   => 'insight_category',
		'hide_empty' => true,
	)
);
?>

<section class="section">
	<div class="container">
		<?php if ( $invergis_categories && ! is_wp_error( $invergis_categories ) ) : ?>
			<nav class="filter-bar" aria-label="<?php esc_attr_e( 'Insight categories', 'invergis' ); ?>">
				<ul class="filter-bar__list">
					<li>
						<a class="filter-bar__link<?php echo is_post_type_archive( 'insight' ) ? ' is-active' : ''; ?>" href="<?php echo esc_url( (string) get_post_type_archive_link( 'insight' ) ); ?>">
							<?php esc_html_e( 'All', 'invergis' ); ?>
						</a>
					</li>
					<?php foreach ( $invergis_categories as $invergis_category ) : ?>
						<li>
							<a
								class="filter-bar__link<?php echo ( $invergis_term && $invergis_term->term_id === $invergis_category->term_id ) ? ' is-active' : ''; ?>"
								href="<?php echo esc_url( (string) get_term_link( $invergis_category ) ); ?>"
							>
								<?php echo esc_html( $invergis_category->name ); ?>
							</a>
						</li>
					<?php endforeach; ?>
				</ul>
			</nav>
		<?php endif; ?>

		<?php if ( have_posts() ) : ?>
			<div class="card-grid card-grid--insights">
				<?php
				while ( have_posts() ) :
					the_post();
					get_template_part( 'template-parts/cards/insight' );
				endwhile;
				?>
			</div>

			<?php invergis_pagination(); ?>
		<?php else : ?>
			<p class="empty-state"><?php esc_html_e( 'No insights have been published in this category yet.', 'invergis' ); ?></p>
		<?php endif; ?>
	</div>
</section>

<?php
get_template_part( 'template-parts/home/cta' );

get_footer();
