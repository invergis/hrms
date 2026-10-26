<?php
/**
 * The 404 template.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

invergis_page_hero(
	array(
		'eyebrow'         => __( 'Error 404', 'invergis' ),
		'title'           => __( 'That page has moved on', 'invergis' ),
		'text'            => __( 'The link may be out of date, or the page may have been renamed. Here is where most people are heading.', 'invergis' ),
		'primary_label'   => __( 'Back to home', 'invergis' ),
		'primary_url'     => home_url( '/' ),
		'secondary_label' => __( 'Explore Our Services', 'invergis' ),
		'secondary_url'   => invergis_services_url(),
		'breadcrumbs'     => false,
	)
);
?>

<section class="section">
	<div class="container container--narrow">
		<div class="search-page__form">
			<?php get_search_form(); ?>
		</div>
	</div>
</section>

<?php
/*
 * The cards are a band of their own rather than sharing the search form's
 * section: the form is a light-page control and would be lost on navy.
 */
?>
<section class="section section--services">
	<div class="section__grid" aria-hidden="true"></div>

	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Popular', 'invergis' ),
				'heading' => __( 'Where visitors usually go next', 'invergis' ),
				'invert'  => true,
			)
		);
		?>

		<div class="card-grid card-grid--services">
			<?php
			foreach ( array_slice( invergis_get_services(), 0, 3 ) as $invergis_index => $invergis_service ) {
				get_template_part(
					'template-parts/cards/service',
					null,
					array(
						'service' => $invergis_service,
						'index'   => $invergis_index,
					)
				);
			}
			?>
		</div>
	</div>
</section>

<?php
get_footer();
