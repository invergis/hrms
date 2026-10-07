<?php
/**
 * Editorial meta boxes.
 *
 * Fields are declared as data and rendered by one generic renderer, so adding a
 * field is a one-line change and the save routine stays a single, auditable
 * function with capability, nonce and sanitisation checks in one place.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Field definitions per meta box.
 *
 * @param string $box Box identifier.
 * @return array<string,array<string,mixed>>
 */
function invergis_meta_fields( $box ) {
	$list_hint  = __( 'One item per line.', 'invergis' );
	$pair_hint  = __( 'One per line, formatted as "Title | Description".', 'invergis' );

	$fields = array(
		'service' => array(
			'menu_title'   => array( 'label' => __( 'Short navigation title', 'invergis' ), 'type' => 'text', 'help' => __( 'Used in the mega menu and footer. Falls back to the post title.', 'invergis' ) ),
			'icon'         => array( 'label' => __( 'Icon', 'invergis' ), 'type' => 'select', 'choices' => 'icons' ),
			'tagline'      => array( 'label' => __( 'Tagline', 'invergis' ), 'type' => 'text', 'help' => __( 'One line shown under the title in the mega menu and hero.', 'invergis' ) ),
			'overview'     => array( 'label' => __( 'Overview paragraph', 'invergis' ), 'type' => 'textarea', 'rows' => 4 ),
			'capabilities' => array( 'label' => __( 'Capabilities', 'invergis' ), 'type' => 'textarea', 'rows' => 10, 'help' => $list_hint . ' ' . __( 'These appear in the mega menu centre column and on the service page.', 'invergis' ) ),
			'tech'         => array( 'label' => __( 'Technology areas', 'invergis' ), 'type' => 'textarea', 'rows' => 5, 'help' => $list_hint ),
			'benefits'     => array( 'label' => __( 'Business benefits', 'invergis' ), 'type' => 'textarea', 'rows' => 6, 'help' => $pair_hint ),
			'contrast'     => array(
				'label' => __( 'Today vs what it takes', 'invergis' ),
				'type'  => 'textarea',
				'rows'  => 6,
				'help'  => __( 'One row per line, formatted as "What teams run into today | What it actually takes". A row missing either half is skipped, and the section is hidden when none remain. Clearing the field restores the wording this theme ships for the service.', 'invergis' ),
			),
			'industries'   => array( 'label' => __( 'Industries served', 'invergis' ), 'type' => 'textarea', 'rows' => 4, 'help' => __( 'One industry slug per line, e.g. financial-services. Leave empty to list every industry.', 'invergis' ) ),
			'case_studies' => array( 'label' => __( 'Related case studies', 'invergis' ), 'type' => 'textarea', 'rows' => 3, 'help' => __( 'One case study slug per line. Leave empty to hide the section.', 'invergis' ) ),
			'featured'     => array( 'label' => __( 'Feature this service on the homepage AI section', 'invergis' ), 'type' => 'checkbox' ),
		),
		'industry' => array(
			'menu_title' => array( 'label' => __( 'Short navigation title', 'invergis' ), 'type' => 'text' ),
			'icon'       => array( 'label' => __( 'Icon', 'invergis' ), 'type' => 'select', 'choices' => 'icons' ),
			'tagline'    => array( 'label' => __( 'Tagline', 'invergis' ), 'type' => 'text' ),
			'overview'   => array( 'label' => __( 'Industry overview', 'invergis' ), 'type' => 'textarea', 'rows' => 4 ),
			'challenges' => array( 'label' => __( 'Industry challenges', 'invergis' ), 'type' => 'textarea', 'rows' => 6, 'help' => $list_hint ),
			'solutions'  => array( 'label' => __( 'Solutions', 'invergis' ), 'type' => 'textarea', 'rows' => 6, 'help' => $pair_hint ),
			'use_cases'  => array( 'label' => __( 'Use cases', 'invergis' ), 'type' => 'textarea', 'rows' => 5, 'help' => $list_hint ),
			'tech'       => array( 'label' => __( 'Capabilities applied', 'invergis' ), 'type' => 'textarea', 'rows' => 5, 'help' => $list_hint ),
		),
		'case_study' => array(
			'cs_region'         => array( 'label' => __( 'Region', 'invergis' ), 'type' => 'text', 'help' => __( 'Shown as a tag at the top, e.g. North America. Leave empty to omit the tag.', 'invergis' ) ),
			'cs_sector'         => array( 'label' => __( 'Industry', 'invergis' ), 'type' => 'text', 'help' => __( 'Shown as a tag at the top, e.g. Financial Services.', 'invergis' ) ),
			'cs_summary'        => array(
				'label' => __( 'Engagement summary', 'invergis' ),
				'type'  => 'textarea',
				'rows'  => 5,
				'help'  => __( 'Fifty to seventy words, set beside the first section as a pull quote. Leave empty to omit the panel.', 'invergis' ),
			),
			'cs_challenge'      => array(
				'label' => __( 'The challenge', 'invergis' ),
				'type'  => 'textarea',
				'rows'  => 6,
				'help'  => __( 'One question per line, formatted as "Question | Answer". For example: What business challenges was the client facing? | Their settlement run took four days.', 'invergis' ),
			),
			'cs_transformation' => array(
				'label' => __( 'The transformation', 'invergis' ),
				'type'  => 'textarea',
				'rows'  => 8,
				'help'  => $pair_hint . ' ' . __( 'Same question-and-answer form as the challenge.', 'invergis' ),
			),
			'cs_impact'         => array(
				'label' => __( 'The impact', 'invergis' ),
				'type'  => 'textarea',
				'rows'  => 5,
				'help'  => __( 'One outcome per line, formatted as "Figure | What it means". For example: 4 days to 40 minutes | The settlement run now finishes before the market opens.', 'invergis' ),
			),
		),
		'job' => array(
			'job_location'         => array( 'label' => __( 'Location', 'invergis' ), 'type' => 'text', 'help' => __( 'For example: Dallas, TX (Hybrid) or Remote — United States.', 'invergis' ) ),
			'job_type'             => array(
				'label'   => __( 'Employment type', 'invergis' ),
				'type'    => 'select',
				'choices' => array(
					'Full-time'        => __( 'Full-time', 'invergis' ),
					'Part-time'        => __( 'Part-time', 'invergis' ),
					'Contract'         => __( 'Contract', 'invergis' ),
					'Contract-to-Hire' => __( 'Contract-to-Hire', 'invergis' ),
					'Internship'       => __( 'Internship', 'invergis' ),
				),
			),
			'job_experience'       => array( 'label' => __( 'Experience required', 'invergis' ), 'type' => 'text', 'help' => __( 'For example: 5+ years.', 'invergis' ) ),
			'job_skills'           => array( 'label' => __( 'Skills', 'invergis' ), 'type' => 'textarea', 'rows' => 4, 'help' => $list_hint ),
			'job_responsibilities' => array( 'label' => __( 'Responsibilities', 'invergis' ), 'type' => 'textarea', 'rows' => 6, 'help' => $list_hint ),
			'job_requirements'     => array( 'label' => __( 'Requirements', 'invergis' ), 'type' => 'textarea', 'rows' => 6, 'help' => $list_hint ),
			'job_benefits'         => array( 'label' => __( 'Benefits', 'invergis' ), 'type' => 'textarea', 'rows' => 4, 'help' => $list_hint ),
			'job_apply_url'        => array( 'label' => __( 'Apply URL', 'invergis' ), 'type' => 'url', 'help' => __( 'Applicant tracking system link. Leave blank to send applicants to the contact page.', 'invergis' ) ),
		),
		'seo' => array(
			'seo_title'       => array( 'label' => __( 'Meta title', 'invergis' ), 'type' => 'text', 'help' => __( 'Overrides the generated title. Aim for under 60 characters.', 'invergis' ) ),
			'seo_description' => array( 'label' => __( 'Meta description', 'invergis' ), 'type' => 'textarea', 'rows' => 3, 'help' => __( 'Aim for 140–160 characters.', 'invergis' ) ),
			'seo_noindex'     => array( 'label' => __( 'Ask search engines not to index this page', 'invergis' ), 'type' => 'checkbox' ),
		),
	);

	return isset( $fields[ $box ] ) ? $fields[ $box ] : array();
}

/**
 * Register the meta boxes.
 */
function invergis_add_meta_boxes() {
	add_meta_box( 'invergis-service', __( 'Service Details', 'invergis' ), 'invergis_render_meta_box', 'service', 'normal', 'high', array( 'box' => 'service' ) );
	add_meta_box( 'invergis-industry', __( 'Industry Details', 'invergis' ), 'invergis_render_meta_box', 'industry', 'normal', 'high', array( 'box' => 'industry' ) );
	add_meta_box( 'invergis-job', __( 'Job Details', 'invergis' ), 'invergis_render_meta_box', 'job', 'normal', 'high', array( 'box' => 'job' ) );
	add_meta_box( 'invergis-case-study', __( 'Case Study Details', 'invergis' ), 'invergis_render_meta_box', 'case_study', 'normal', 'high', array( 'box' => 'case_study' ) );

	if ( invergis_seo_enabled() ) {
		foreach ( get_post_types( array( 'public' => true ) ) as $post_type ) {
			if ( 'attachment' === $post_type ) {
				continue;
			}
			add_meta_box( 'invergis-seo', __( 'Search & Sharing', 'invergis' ), 'invergis_render_meta_box', $post_type, 'normal', 'low', array( 'box' => 'seo' ) );
		}
	}
}
add_action( 'add_meta_boxes', 'invergis_add_meta_boxes' );

/**
 * Render a declared meta box.
 *
 * @param WP_Post $post     Post being edited.
 * @param array   $meta_box Box registration array.
 */
function invergis_render_meta_box( $post, $meta_box ) {
	$box    = $meta_box['args']['box'];
	$fields = invergis_meta_fields( $box );

	wp_nonce_field( 'invergis_save_meta_' . $box, 'invergis_meta_nonce_' . $box );

	echo '<div class="invergis-meta">';

	foreach ( $fields as $key => $field ) {
		$meta_key = '_invergis_' . $key;
		$value    = get_post_meta( $post->ID, $meta_key, true );
		$field_id = 'invergis-field-' . $key;

		echo '<p class="invergis-meta__field">';

		if ( 'checkbox' === $field['type'] ) {
			printf(
				'<label for="%1$s"><input type="checkbox" id="%1$s" name="%2$s" value="1" %3$s> %4$s</label>',
				esc_attr( $field_id ),
				esc_attr( $meta_key ),
				checked( '1', $value, false ),
				esc_html( $field['label'] )
			);
		} else {
			printf( '<label for="%s"><strong>%s</strong></label><br>', esc_attr( $field_id ), esc_html( $field['label'] ) );

			switch ( $field['type'] ) {
				case 'textarea':
					printf(
						'<textarea id="%1$s" name="%2$s" rows="%3$d" class="large-text code">%4$s</textarea>',
						esc_attr( $field_id ),
						esc_attr( $meta_key ),
						isset( $field['rows'] ) ? (int) $field['rows'] : 4,
						esc_textarea( $value )
					);
					break;

				case 'select':
					$choices = ( isset( $field['choices'] ) && 'icons' === $field['choices'] )
						? invergis_selectable_icons()
						: (array) $field['choices'];

					printf( '<select id="%1$s" name="%2$s">', esc_attr( $field_id ), esc_attr( $meta_key ) );
					printf( '<option value="">%s</option>', esc_html__( '— Select —', 'invergis' ) );
					foreach ( $choices as $choice_value => $choice_label ) {
						printf(
							'<option value="%1$s" %2$s>%3$s</option>',
							esc_attr( $choice_value ),
							selected( $choice_value, $value, false ),
							esc_html( $choice_label )
						);
					}
					echo '</select>';
					break;

				default:
					printf(
						'<input type="%1$s" id="%2$s" name="%3$s" value="%4$s" class="large-text">',
						esc_attr( 'url' === $field['type'] ? 'url' : 'text' ),
						esc_attr( $field_id ),
						esc_attr( $meta_key ),
						esc_attr( $value )
					);
			}
		}

		if ( ! empty( $field['help'] ) ) {
			printf( '<br><span class="description">%s</span>', esc_html( $field['help'] ) );
		}

		echo '</p>';
	}

	echo '</div>';
}

/**
 * Persist meta box values.
 *
 * @param int     $post_id Post being saved.
 * @param WP_Post $post    Post object.
 */
function invergis_save_meta( $post_id, $post ) {
	if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
		return;
	}

	if ( wp_is_post_revision( $post_id ) || ! current_user_can( 'edit_post', $post_id ) ) {
		return;
	}

	$boxes = array( $post->post_type, 'seo' );

	foreach ( $boxes as $box ) {
		$fields = invergis_meta_fields( $box );
		if ( ! $fields ) {
			continue;
		}

		$nonce_field = 'invergis_meta_nonce_' . $box;
		if ( empty( $_POST[ $nonce_field ] ) ) {
			continue;
		}

		$nonce = sanitize_text_field( wp_unslash( $_POST[ $nonce_field ] ) );
		if ( ! wp_verify_nonce( $nonce, 'invergis_save_meta_' . $box ) ) {
			continue;
		}

		foreach ( $fields as $key => $field ) {
			$meta_key = '_invergis_' . $key;

			if ( 'checkbox' === $field['type'] ) {
				if ( empty( $_POST[ $meta_key ] ) ) {
					delete_post_meta( $post_id, $meta_key );
				} else {
					update_post_meta( $post_id, $meta_key, '1' );
				}
				continue;
			}

			if ( ! isset( $_POST[ $meta_key ] ) ) {
				continue;
			}

			$raw = wp_unslash( $_POST[ $meta_key ] ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Sanitized on the next lines.

			switch ( $field['type'] ) {
				case 'textarea':
					$value = sanitize_textarea_field( $raw );
					break;
				case 'url':
					$value = esc_url_raw( $raw );
					break;
				case 'select':
					$choices = ( isset( $field['choices'] ) && 'icons' === $field['choices'] )
						? invergis_selectable_icons()
						: (array) $field['choices'];
					$value   = array_key_exists( $raw, $choices ) ? $raw : '';
					break;
				default:
					$value = sanitize_text_field( $raw );
			}

			if ( '' === $value ) {
				delete_post_meta( $post_id, $meta_key );
			} else {
				update_post_meta( $post_id, $meta_key, $value );
			}
		}
	}
}
add_action( 'save_post', 'invergis_save_meta', 10, 2 );

/**
 * Light styling for the meta boxes.
 *
 * @param string $hook Current admin page.
 */
function invergis_admin_styles( $hook ) {
	if ( ! in_array( $hook, array( 'post.php', 'post-new.php' ), true ) ) {
		return;
	}

	$css = '.invergis-meta__field{margin:0 0 18px}.invergis-meta__field label strong{display:inline-block;margin-bottom:4px}.invergis-meta .description{color:#646970;font-style:normal}';
	wp_register_style( 'invergis-admin', false, array(), INVERGIS_VERSION ); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.NotInFooter
	wp_enqueue_style( 'invergis-admin' );
	wp_add_inline_style( 'invergis-admin', $css );
}
add_action( 'admin_enqueue_scripts', 'invergis_admin_styles' );

/**
 * Surface job location and type as sortable admin columns.
 *
 * @param array $columns Existing columns.
 * @return array
 */
function invergis_job_columns( $columns ) {
	$new = array();

	foreach ( $columns as $key => $label ) {
		$new[ $key ] = $label;
		if ( 'title' === $key ) {
			$new['invergis_location'] = __( 'Location', 'invergis' );
			$new['invergis_type']     = __( 'Type', 'invergis' );
		}
	}

	return $new;
}
add_filter( 'manage_job_posts_columns', 'invergis_job_columns' );

/**
 * Render the custom job columns.
 *
 * @param string $column  Column key.
 * @param int    $post_id Post ID.
 */
function invergis_job_column_content( $column, $post_id ) {
	if ( 'invergis_location' === $column ) {
		echo esc_html( get_post_meta( $post_id, '_invergis_job_location', true ) );
	} elseif ( 'invergis_type' === $column ) {
		echo esc_html( get_post_meta( $post_id, '_invergis_job_type', true ) );
	}
}
add_action( 'manage_job_posts_custom_column', 'invergis_job_column_content', 10, 2 );
