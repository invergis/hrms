<?php
/**
 * A single case study.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();

	invergis_page_hero(
		array(
			'eyebrow'       => __( 'Case Study', 'invergis' ),
			'title'         => get_the_title(),
			'text'          => get_the_excerpt(),
			'primary_label' => '',
		)
	);
	?>

	<section class="section">
		<div class="container container--narrow">
			<?php if ( has_post_thumbnail() ) : ?>
				<figure class="entry-media entry-media--inline">
					<?php the_post_thumbnail( 'invergis-feature', array( 'decoding' => 'async' ) ); ?>
				</figure>
			<?php endif; ?>

			<div class="entry-content">
				<?php the_content(); ?>
			</div>
		</div>
	</section>

	<?php
	get_template_part( 'template-parts/home/cta' );

endwhile;

get_footer();
