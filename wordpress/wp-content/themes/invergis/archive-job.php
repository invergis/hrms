<?php
/**
 * Careers archive — the open positions listing.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

invergis_page_hero(
	array(
		'eyebrow'         => __( 'Careers', 'invergis' ),
		'title'           => __( 'Build What Comes Next, With Us', 'invergis' ),
		'text'            => __( 'We hire engineers, architects and consultants who want their work in production and in front of the people it changes.', 'invergis' ),
		'primary_label'   => __( 'View open positions', 'invergis' ),
		'primary_url'     => '#open-positions',
		'secondary_label' => invergis_cta_label(),
		'secondary_url'   => invergis_cta_url(),
	)
);
?>

<section class="section" id="open-positions">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Open Positions', 'invergis' ),
				'heading' => __( 'Roles we are hiring for', 'invergis' ),
			)
		);

		$invergis_departments = get_terms(
			array(
				'taxonomy'   => 'job_department',
				'hide_empty' => true,
			)
		);

		if ( $invergis_departments && ! is_wp_error( $invergis_departments ) ) :
			?>
			<nav class="filter-bar" aria-label="<?php esc_attr_e( 'Departments', 'invergis' ); ?>">
				<ul class="filter-bar__list">
					<li>
						<a class="filter-bar__link<?php echo is_post_type_archive( 'job' ) ? ' is-active' : ''; ?>" href="<?php echo esc_url( (string) get_post_type_archive_link( 'job' ) ); ?>">
							<?php esc_html_e( 'All teams', 'invergis' ); ?>
						</a>
					</li>
					<?php
					$invergis_current_term = is_tax() ? get_queried_object_id() : 0;
					foreach ( $invergis_departments as $invergis_department ) :
						?>
						<li>
							<a
								class="filter-bar__link<?php echo ( $invergis_current_term === $invergis_department->term_id ) ? ' is-active' : ''; ?>"
								href="<?php echo esc_url( (string) get_term_link( $invergis_department ) ); ?>"
							>
								<?php echo esc_html( $invergis_department->name ); ?>
							</a>
						</li>
					<?php endforeach; ?>
				</ul>
			</nav>
		<?php endif; ?>

		<?php if ( have_posts() ) : ?>
			<div class="job-list">
				<?php
				while ( have_posts() ) :
					the_post();
					get_template_part( 'template-parts/cards/job' );
				endwhile;
				?>
			</div>

			<?php invergis_pagination(); ?>
		<?php else : ?>
			<div class="empty-state">
				<p><?php esc_html_e( 'There are no open positions listed right now.', 'invergis' ); ?></p>
				<p>
					<?php esc_html_e( 'We still like meeting strong engineers early — send us your background and we will be in touch when a role opens.', 'invergis' ); ?>
				</p>
				<?php invergis_button( __( 'Introduce yourself', 'invergis' ), invergis_cta_url(), array( 'style' => 'primary' ) ); ?>
			</div>
		<?php endif; ?>
	</div>
</section>

<?php
get_template_part( 'template-parts/home/cta' );

get_footer();
