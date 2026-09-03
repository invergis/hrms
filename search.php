<?php
/**
 * Search results.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

invergis_page_hero(
	array(
		'eyebrow'       => __( 'Search', 'invergis' ),
		/* translators: %s: search query. */
		'title'         => sprintf( __( 'Results for “%s”', 'invergis' ), get_search_query() ),
		'text'          => sprintf(
			/* translators: %d: number of results. */
			_n( '%d result found.', '%d results found.', (int) $wp_query->found_posts, 'invergis' ),
			(int) $wp_query->found_posts
		),
		'primary_label' => '',
	)
);
?>

<section class="section">
	<div class="container container--narrow">
		<div class="search-page__form">
			<?php get_search_form(); ?>
		</div>

		<?php if ( have_posts() ) : ?>
			<ul class="search-results">
				<?php
				while ( have_posts() ) :
					the_post();
					$invergis_type = get_post_type_object( get_post_type() );
					?>
					<li class="search-result">
						<p class="search-result__type"><?php echo esc_html( $invergis_type ? $invergis_type->labels->singular_name : '' ); ?></p>
						<h2 class="search-result__title">
							<a href="<?php the_permalink(); ?>"><?php the_title(); ?></a>
						</h2>
						<p class="search-result__excerpt"><?php echo esc_html( wp_trim_words( get_the_excerpt(), 28, '…' ) ); ?></p>
					</li>
				<?php endwhile; ?>
			</ul>

			<?php invergis_pagination(); ?>
		<?php else : ?>
			<div class="empty-state">
				<p><?php esc_html_e( 'Nothing matched that search.', 'invergis' ); ?></p>
				<p><?php esc_html_e( 'Try a broader term, or browse our services and insights.', 'invergis' ); ?></p>
				<div class="empty-state__actions">
					<?php
					invergis_button( __( 'Explore Our Services', 'invergis' ), invergis_services_url(), array( 'style' => 'primary' ) );
					invergis_button( __( 'Read insights', 'invergis' ), (string) get_post_type_archive_link( 'insight' ), array( 'style' => 'secondary' ) );
					?>
				</div>
			</div>
		<?php endif; ?>
	</div>
</section>

<?php
get_footer();
