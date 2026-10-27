<?php
/**
 * Template Name: Careers
 * Template Post Type: page
 *
 * A careers landing page that pulls open positions from the job post type.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();

	// A page assembled in Elementor is the whole page: the builder's canvas
	// replaces this template's own sections rather than being squeezed into the
	// column they leave for editor content.
	if ( invergis_page_built_with_elementor( get_the_ID() ) ) {
		the_content();
		get_footer();
		return;
	}

	invergis_page_hero(
		array(
			'eyebrow'         => __( 'Careers', 'invergis' ),
			'title'           => get_the_title() ? get_the_title() : __( 'Build What Comes Next, With Us', 'invergis' ),
			'text'            => has_excerpt() ? get_the_excerpt() : __( 'We hire engineers, architects and consultants who want their work in production and in front of the people it changes.', 'invergis' ),
			'primary_label'   => __( 'View open positions', 'invergis' ),
			'primary_url'     => '#open-positions',
			'secondary_label' => invergis_cta_label(),
			'secondary_url'   => invergis_cta_url(),
		)
	);

	if ( trim( wp_strip_all_tags( get_the_content() ) ) ) :
		?>
		<section class="section section--overview">
			<div class="container container--narrow entry-content">
				<?php the_content(); ?>
			</div>
		</section>
		<?php
	endif;
	?>

	<section class="section section--muted" id="open-positions">
		<div class="container">
			<?php
			invergis_section_header(
				array(
					'eyebrow' => __( 'Open Positions', 'invergis' ),
					'heading' => __( 'Roles we are hiring for', 'invergis' ),
				)
			);

			$invergis_jobs = new WP_Query(
				array(
					'post_type'      => 'job',
					'post_status'    => 'publish',
					'posts_per_page' => 20,
					'no_found_rows'  => true,
				)
			);

			if ( $invergis_jobs->have_posts() ) :
				?>
				<div class="job-list">
					<?php
					while ( $invergis_jobs->have_posts() ) :
						$invergis_jobs->the_post();
						get_template_part( 'template-parts/cards/job' );
					endwhile;
					wp_reset_postdata();
					?>
				</div>

				<p class="section-footer-link">
					<?php invergis_button( __( 'All open positions', 'invergis' ), (string) get_post_type_archive_link( 'job' ), array( 'style' => 'link' ) ); ?>
				</p>
			<?php else : ?>
				<div class="empty-state">
					<p><?php esc_html_e( 'There are no open positions listed right now.', 'invergis' ); ?></p>
					<?php invergis_button( __( 'Introduce yourself', 'invergis' ), invergis_cta_url(), array( 'style' => 'primary' ) ); ?>
				</div>
			<?php endif; ?>
		</div>
	</section>

	<?php
	// The same section the homepage runs, argued for the person reading this
	// page: a candidate is not buying an engagement model. Heading and
	// paragraph are the editor's under Customize -> Careers Page; the reasons
	// are a filter, because they are the pitch rather than a setting.
	get_template_part(
		'template-parts/home/why',
		null,
		array(
			'eyebrow' => __( 'Why Join Us', 'invergis' ),
			'heading' => invergis_mod( 'careers_why_heading' ),
			'text'    => invergis_mod( 'careers_why_text' ),
			'reasons' => invergis_default_candidate_reasons(),
		)
	);

	get_template_part( 'template-parts/home/cta' );

endwhile;

get_footer();
