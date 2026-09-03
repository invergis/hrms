<?php
/**
 * A single job posting.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();

	$invergis_job   = invergis_get_job( get_the_ID() );
	$invergis_apply = $invergis_job['apply_url'] ? $invergis_job['apply_url'] : invergis_cta_url();

	invergis_page_hero(
		array(
			'eyebrow'         => __( 'Careers', 'invergis' ),
			'title'           => get_the_title(),
			'text'            => get_the_excerpt(),
			'primary_label'   => __( 'Apply for this role', 'invergis' ),
			'primary_url'     => $invergis_apply,
			'secondary_label' => __( 'All open positions', 'invergis' ),
			'secondary_url'   => (string) get_post_type_archive_link( 'job' ),
		)
	);
	?>

	<section class="section">
		<div class="container job-layout">
			<div class="job-layout__main entry-content">
				<?php the_content(); ?>

				<?php
				$invergis_lists = array(
					'responsibilities' => __( 'Responsibilities', 'invergis' ),
					'requirements'     => __( 'Requirements', 'invergis' ),
					'benefits'         => __( 'Benefits', 'invergis' ),
				);

				foreach ( $invergis_lists as $invergis_key => $invergis_label ) :
					if ( empty( $invergis_job[ $invergis_key ] ) ) {
						continue;
					}
					?>
					<h2><?php echo esc_html( $invergis_label ); ?></h2>
					<ul class="checklist">
						<?php foreach ( $invergis_job[ $invergis_key ] as $invergis_item ) : ?>
							<li><?php invergis_icon( 'check', array( 'size' => 18 ) ); ?><span><?php echo esc_html( $invergis_item ); ?></span></li>
						<?php endforeach; ?>
					</ul>
				<?php endforeach; ?>
			</div>

			<aside class="job-layout__aside">
				<div class="job-summary">
					<h2 class="job-summary__title"><?php esc_html_e( 'Role summary', 'invergis' ); ?></h2>

					<dl class="job-summary__list">
						<?php if ( $invergis_job['location'] ) : ?>
							<div><dt><?php esc_html_e( 'Location', 'invergis' ); ?></dt><dd><?php echo esc_html( $invergis_job['location'] ); ?></dd></div>
						<?php endif; ?>

						<?php if ( $invergis_job['employment_type'] ) : ?>
							<div><dt><?php esc_html_e( 'Employment type', 'invergis' ); ?></dt><dd><?php echo esc_html( $invergis_job['employment_type'] ); ?></dd></div>
						<?php endif; ?>

						<?php if ( $invergis_job['experience'] ) : ?>
							<div><dt><?php esc_html_e( 'Experience', 'invergis' ); ?></dt><dd><?php echo esc_html( $invergis_job['experience'] ); ?></dd></div>
						<?php endif; ?>

						<?php
						$invergis_departments = get_the_terms( get_the_ID(), 'job_department' );
						if ( $invergis_departments && ! is_wp_error( $invergis_departments ) ) :
							?>
							<div>
								<dt><?php esc_html_e( 'Team', 'invergis' ); ?></dt>
								<dd><?php echo esc_html( $invergis_departments[0]->name ); ?></dd>
							</div>
						<?php endif; ?>

						<div>
							<dt><?php esc_html_e( 'Posted', 'invergis' ); ?></dt>
							<dd><time datetime="<?php echo esc_attr( get_the_date( DATE_W3C ) ); ?>"><?php echo esc_html( get_the_date() ); ?></time></dd>
						</div>
					</dl>

					<?php if ( $invergis_job['skills'] ) : ?>
						<h3 class="job-summary__subtitle"><?php esc_html_e( 'Skills', 'invergis' ); ?></h3>
						<ul class="job-card__skills">
							<?php foreach ( $invergis_job['skills'] as $invergis_skill ) : ?>
								<li><?php echo esc_html( $invergis_skill ); ?></li>
							<?php endforeach; ?>
						</ul>
					<?php endif; ?>

					<?php
					invergis_button(
						__( 'Apply for this role', 'invergis' ),
						$invergis_apply,
						array(
							'style' => 'primary',
							'class' => 'job-summary__apply',
							'attrs' => $invergis_job['apply_url'] ? array( 'rel' => 'noopener', 'target' => '_blank' ) : array(),
						)
					);
					?>
				</div>
			</aside>
		</div>
	</section>

	<?php
	get_template_part(
		'template-parts/home/cta',
		null,
		array(
			'heading' => __( 'Not the right role?', 'invergis' ),
			'text'    => __( 'Send us your background anyway. We open roles continuously and keep strong engineers in mind.', 'invergis' ),
		)
	);

endwhile;

get_footer();
