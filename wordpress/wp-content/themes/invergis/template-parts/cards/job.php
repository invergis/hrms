<?php
/**
 * Job card. Expects to run inside the loop.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_job = invergis_get_job( get_the_ID() );
?>
<article id="job-<?php the_ID(); ?>" <?php post_class( 'job-card' ); ?> data-reveal>
	<div class="job-card__body">
		<h3 class="job-card__title">
			<a href="<?php the_permalink(); ?>"><?php the_title(); ?></a>
		</h3>

		<ul class="job-card__meta">
			<?php if ( $invergis_job['location'] ) : ?>
				<li><?php invergis_icon( 'pin', array( 'size' => 16 ) ); ?><span><?php echo esc_html( $invergis_job['location'] ); ?></span></li>
			<?php endif; ?>

			<?php if ( $invergis_job['employment_type'] ) : ?>
				<li><?php invergis_icon( 'briefcase', array( 'size' => 16 ) ); ?><span><?php echo esc_html( $invergis_job['employment_type'] ); ?></span></li>
			<?php endif; ?>

			<?php if ( $invergis_job['experience'] ) : ?>
				<li><?php invergis_icon( 'level', array( 'size' => 16 ) ); ?><span><?php echo esc_html( $invergis_job['experience'] ); ?></span></li>
			<?php endif; ?>
		</ul>

		<?php if ( $invergis_job['skills'] ) : ?>
			<ul class="job-card__skills">
				<?php foreach ( array_slice( $invergis_job['skills'], 0, 5 ) as $invergis_skill ) : ?>
					<li><?php echo esc_html( $invergis_skill ); ?></li>
				<?php endforeach; ?>
			</ul>
		<?php endif; ?>
	</div>

	<div class="job-card__action">
		<a class="btn btn--secondary" href="<?php the_permalink(); ?>">
			<?php esc_html_e( 'View role', 'invergis' ); ?>
			<span class="screen-reader-text"><?php the_title(); ?></span>
			<?php invergis_icon( 'arrow-right', array( 'size' => 16, 'class' => 'btn__icon' ) ); ?>
		</a>
	</div>
</article>
