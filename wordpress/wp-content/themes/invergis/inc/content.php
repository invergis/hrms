<?php
/**
 * Content access layer.
 *
 * Every consumer of service and industry data — the mega menu, the homepage
 * grids, the footer, the detail templates and the Elementor widgets — reads
 * through these functions. Records come from the `service` / `industry` post
 * types when they exist and fall back to the bundled defaults otherwise, so the
 * site is never structurally empty and there is exactly one shape to render.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Split a textarea meta value into a clean list.
 *
 * @param string $raw Raw newline-separated value.
 * @return string[]
 */
function invergis_lines_to_array( $raw ) {
	if ( ! is_string( $raw ) || '' === trim( $raw ) ) {
		return array();
	}

	$lines = preg_split( '/\r\n|\r|\n/', $raw );
	$lines = array_map( 'trim', (array) $lines );

	return array_values( array_filter( $lines, 'strlen' ) );
}

/**
 * Split a textarea of "Title | Description" rows into structured pairs.
 *
 * @param string $raw Raw newline-separated value.
 * @return array<int,array{title:string,text:string}>
 */
function invergis_lines_to_pairs( $raw ) {
	$pairs = array();

	foreach ( invergis_lines_to_array( $raw ) as $line ) {
		$parts   = array_map( 'trim', explode( '|', $line, 2 ) );
		$pairs[] = array(
			'title' => $parts[0],
			'text'  => isset( $parts[1] ) ? $parts[1] : '',
		);
	}

	return $pairs;
}

/**
 * Normalized service records in navigation order.
 *
 * @param int $limit Maximum records to return, or -1 for all.
 * @return array<int,array<string,mixed>>
 */
function invergis_get_services( $limit = -1 ) {
	static $cache = null;

	if ( null === $cache ) {
		$cache = invergis_build_records( 'service', 'invergis_default_services' );
	}

	$records = $cache;

	if ( $limit > 0 ) {
		$records = array_slice( $records, 0, $limit );
	}

	/**
	 * Filter the service records used across the theme.
	 *
	 * @param array $records Normalized service records.
	 */
	return apply_filters( 'invergis_services', $records );
}

/**
 * Normalized industry records in navigation order.
 *
 * @param int $limit Maximum records to return, or -1 for all.
 * @return array<int,array<string,mixed>>
 */
function invergis_get_industries( $limit = -1 ) {
	static $cache = null;

	if ( null === $cache ) {
		$cache = invergis_build_records( 'industry', 'invergis_default_industries' );
	}

	$records = $cache;

	if ( $limit > 0 ) {
		$records = array_slice( $records, 0, $limit );
	}

	/** This filter is documented in inc/content.php */
	return apply_filters( 'invergis_industries', $records );
}

/**
 * Build normalized records for a post type, falling back to bundled defaults.
 *
 * @param string   $post_type        Post type name.
 * @param callable $defaults_callback Function returning the seed array.
 * @return array<int,array<string,mixed>>
 */
function invergis_build_records( $post_type, $defaults_callback ) {
	$defaults = call_user_func( $defaults_callback );

	$posts = get_posts(
		array(
			'post_type'              => $post_type,
			'post_status'            => 'publish',
			'posts_per_page'         => 100,
			'orderby'                => array( 'menu_order' => 'ASC', 'date' => 'ASC' ),
			'no_found_rows'          => true,
			'update_post_term_cache' => false,
		)
	);

	if ( empty( $posts ) ) {
		// Nothing published yet: render the bundled defaults so navigation works.
		$records = array();
		foreach ( $defaults as $slug => $data ) {
			$records[] = invergis_normalize_record( $slug, $data, null, $post_type );
		}
		return $records;
	}

	$records = array();
	foreach ( $posts as $post ) {
		$data      = isset( $defaults[ $post->post_name ] ) ? $defaults[ $post->post_name ] : array();
		$records[] = invergis_normalize_record( $post->post_name, $data, $post, $post_type );
	}

	return $records;
}

/**
 * Merge a post and its meta over the bundled defaults into one flat record.
 *
 * @param string       $slug      Record slug.
 * @param array        $defaults  Bundled default data for the slug.
 * @param WP_Post|null $post      Matching post, when one exists.
 * @param string       $post_type Post type name.
 * @return array<string,mixed>
 */
function invergis_normalize_record( $slug, $defaults, $post = null, $post_type = 'service' ) {
	$defaults = wp_parse_args(
		$defaults,
		array(
			'title'        => '',
			'menu_title'   => '',
			'icon'         => 'default',
			'tagline'      => '',
			'excerpt'      => '',
			'overview'     => '',
			'capabilities' => array(),
			'tech'         => array(),
			'benefits'     => array(),
			'challenges'   => array(),
			'solutions'    => array(),
			'contrast'     => array(),
			'use_cases'    => array(),
			'industries'   => array(),
			'case_studies' => array(),
			'featured'     => false,
		)
	);

	$record = array(
		'id'        => $post ? (int) $post->ID : 0,
		'slug'      => $slug,
		'post_type' => $post_type,
		'url'       => $post ? get_permalink( $post ) : invergis_fallback_permalink( $post_type, $slug ),
		'image_id'  => $post ? (int) get_post_thumbnail_id( $post ) : 0,
	);

	$record['title']      = $post ? get_the_title( $post ) : $defaults['title'];
	$record['menu_title'] = $defaults['menu_title'] ? $defaults['menu_title'] : $record['title'];
	$record['icon']       = $defaults['icon'];
	$record['tagline']    = $defaults['tagline'];
	$record['overview']   = $defaults['overview'];
	$record['featured']   = (bool) $defaults['featured'];

	if ( $post ) {
		$meta = array(
			'menu_title'   => get_post_meta( $post->ID, '_invergis_menu_title', true ),
			'icon'         => get_post_meta( $post->ID, '_invergis_icon', true ),
			'tagline'      => get_post_meta( $post->ID, '_invergis_tagline', true ),
			'overview'     => get_post_meta( $post->ID, '_invergis_overview', true ),
			'featured'     => get_post_meta( $post->ID, '_invergis_featured', true ),
		);

		foreach ( array( 'menu_title', 'icon', 'tagline', 'overview' ) as $key ) {
			if ( '' !== trim( (string) $meta[ $key ] ) ) {
				$record[ $key ] = $meta[ $key ];
			}
		}

		if ( '' !== $meta['featured'] ) {
			$record['featured'] = ( '1' === $meta['featured'] );
		}

		$excerpt           = has_excerpt( $post ) ? get_the_excerpt( $post ) : $defaults['excerpt'];
		$record['excerpt'] = $excerpt;

		$lists = array(
			'capabilities' => '_invergis_capabilities',
			'tech'         => '_invergis_tech',
			'challenges'   => '_invergis_challenges',
			'use_cases'    => '_invergis_use_cases',
			'industries'   => '_invergis_industries',
			'case_studies' => '_invergis_case_studies',
		);
		foreach ( $lists as $key => $meta_key ) {
			$stored          = invergis_lines_to_array( get_post_meta( $post->ID, $meta_key, true ) );
			$record[ $key ]  = $stored ? $stored : $defaults[ $key ];
		}

		$pairs = array(
			'benefits'  => '_invergis_benefits',
			'solutions' => '_invergis_solutions',
			'contrast'  => '_invergis_contrast',
		);
		foreach ( $pairs as $key => $meta_key ) {
			$stored         = invergis_lines_to_pairs( get_post_meta( $post->ID, $meta_key, true ) );
			$record[ $key ] = $stored ? $stored : $defaults[ $key ];
		}
	} else {
		$record['excerpt']      = $defaults['excerpt'];
		$record['capabilities'] = $defaults['capabilities'];
		$record['tech']         = $defaults['tech'];
		$record['benefits']     = $defaults['benefits'];
		$record['challenges']   = $defaults['challenges'];
		$record['solutions']    = $defaults['solutions'];
		$record['contrast']     = $defaults['contrast'];
		$record['use_cases']    = $defaults['use_cases'];
		$record['industries']   = $defaults['industries'];
		$record['case_studies'] = $defaults['case_studies'];
	}

	return $record;
}

/**
 * The bundled illustration for a record, if the theme ships one.
 *
 * Each service and industry has artwork drawn from its own subject, so a grid
 * is never a wall of flat colour before anyone has uploaded a photograph. A
 * featured image always wins: set one and it replaces this everywhere.
 *
 * @param array $record Normalized record.
 * @return string Absolute URL, or an empty string when there is no artwork.
 */
function invergis_record_artwork( $record ) {
	if ( empty( $record['slug'] ) ) {
		return '';
	}

	$slug = sanitize_file_name( $record['slug'] );
	$file = 'assets/images/records/' . $slug . '.svg';

	// Cache the lookup: a grid asks for this once per card.
	static $exists = array();

	if ( ! isset( $exists[ $slug ] ) ) {
		$exists[ $slug ] = file_exists( INVERGIS_DIR . $file );
	}

	return $exists[ $slug ] ? INVERGIS_URI . $file : '';
}

/**
 * The image that stands for a record in a panel: its own photograph where one
 * has been set, the bundled drawing otherwise.
 *
 * The industries panel shows one of these per sector and swaps between them,
 * so every record has to resolve to something — a gap in the set reads as a
 * broken page rather than as a missing photo.
 *
 * @param array  $record Normalized record.
 * @param string $size   Image size for a featured image.
 * @return string Absolute URL, or an empty string when there is nothing at all.
 */
function invergis_record_image( $record, $size = 'large' ) {
	if ( ! empty( $record['image_id'] ) ) {
		$src = wp_get_attachment_image_src( (int) $record['image_id'], $size );

		if ( ! empty( $src[0] ) ) {
			return $src[0];
		}
	}

	return invergis_record_artwork( $record );
}

/**
 * Permalink for a record that has no post yet.
 *
 * @param string $post_type Post type name.
 * @param string $slug      Record slug.
 * @return string
 */
function invergis_fallback_permalink( $post_type, $slug ) {
	$base = 'industry' === $post_type ? 'industries' : 'services';

	return home_url( user_trailingslashit( $base . '/' . $slug ) );
}

/**
 * Fetch one normalized record by slug or post ID.
 *
 * @param string|int $identifier Slug or post ID.
 * @param string     $type       'service' or 'industry'.
 * @return array<string,mixed>|null
 */
function invergis_get_record( $identifier, $type = 'service' ) {
	$records = 'industry' === $type ? invergis_get_industries() : invergis_get_services();

	foreach ( $records as $record ) {
		if ( $record['slug'] === $identifier || ( is_numeric( $identifier ) && (int) $identifier === $record['id'] ) ) {
			return $record;
		}
	}

	return null;
}

/**
 * The record matching the current singular view, if any.
 *
 * @return array<string,mixed>|null
 */
function invergis_current_record() {
	if ( ! is_singular( array( 'service', 'industry' ) ) ) {
		return null;
	}

	return invergis_get_record( get_post_field( 'post_name', get_queried_object_id() ), get_post_type() );
}

/**
 * Structured detail fields for a job posting.
 *
 * @param int $post_id Job post ID.
 * @return array<string,mixed>
 */
function invergis_get_job( $post_id ) {
	return array(
		'location'         => (string) get_post_meta( $post_id, '_invergis_job_location', true ),
		'employment_type'  => (string) get_post_meta( $post_id, '_invergis_job_type', true ),
		'experience'       => (string) get_post_meta( $post_id, '_invergis_job_experience', true ),
		'skills'           => invergis_lines_to_array( get_post_meta( $post_id, '_invergis_job_skills', true ) ),
		'responsibilities' => invergis_lines_to_array( get_post_meta( $post_id, '_invergis_job_responsibilities', true ) ),
		'requirements'     => invergis_lines_to_array( get_post_meta( $post_id, '_invergis_job_requirements', true ) ),
		'benefits'         => invergis_lines_to_array( get_post_meta( $post_id, '_invergis_job_benefits', true ) ),
		'apply_url'        => (string) get_post_meta( $post_id, '_invergis_job_apply_url', true ),
	);
}
