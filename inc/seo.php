<?php
/**
 * SEO: meta tags, social cards and JSON-LD schema.
 *
 * Every output here stands down automatically when a dedicated SEO plugin is
 * active, so the theme never competes with Yoast, Rank Math or SEOPress for the
 * same tags.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Whether the theme should emit its own SEO markup.
 *
 * @return bool
 */
function invergis_seo_enabled() {
	if ( ! get_theme_mod( 'invergis_seo_enabled', true ) ) {
		return false;
	}

	$plugin_markers = array(
		'WPSEO_VERSION',            // Yoast SEO.
		'RANK_MATH_VERSION',        // Rank Math.
		'SEOPRESS_VERSION',         // SEOPress.
		'AIOSEO_VERSION',           // All in One SEO.
	);

	foreach ( $plugin_markers as $marker ) {
		if ( defined( $marker ) ) {
			return false;
		}
	}

	return true;
}

/**
 * The description for the current view.
 *
 * @return string
 */
function invergis_meta_description() {
	$description = '';

	if ( is_singular() ) {
		$custom = get_post_meta( get_the_ID(), '_invergis_seo_description', true );

		if ( $custom ) {
			$description = $custom;
		} elseif ( has_excerpt() ) {
			$description = get_the_excerpt();
		} else {
			$record = invergis_current_record();
			if ( $record && $record['excerpt'] ) {
				$description = $record['excerpt'];
			} else {
				$description = wp_trim_words( wp_strip_all_tags( strip_shortcodes( get_the_content() ) ), 32, '…' );
			}
		}
	} elseif ( is_post_type_archive() ) {
		$object      = get_queried_object();
		$description = $object instanceof WP_Post_Type ? $object->description : '';
	} elseif ( is_tax() || is_category() || is_tag() ) {
		$description = term_description();
	} elseif ( is_front_page() ) {
		$description = invergis_mod( 'company_summary', get_bloginfo( 'description' ) );
	}

	if ( ! $description ) {
		$description = get_bloginfo( 'description' );
	}

	return trim( wp_strip_all_tags( $description ) );
}

/**
 * The sharing image for the current view.
 *
 * @return string
 */
function invergis_share_image() {
	if ( is_singular() && has_post_thumbnail() ) {
		$image = get_the_post_thumbnail_url( get_the_ID(), 'invergis-feature' );
		if ( $image ) {
			return $image;
		}
	}

	$default = invergis_mod( 'seo_share_image', '' );
	if ( $default ) {
		return $default;
	}

	$logo_id = (int) get_theme_mod( 'custom_logo' );

	return $logo_id ? (string) wp_get_attachment_image_url( $logo_id, 'full' ) : '';
}

/**
 * Print meta description, canonical, robots and social card tags.
 */
function invergis_head_meta() {
	if ( ! invergis_seo_enabled() ) {
		return;
	}

	$description = invergis_meta_description();
	$image       = invergis_share_image();
	$title       = wp_get_document_title();

	if ( is_singular() ) {
		$custom_title = get_post_meta( get_the_ID(), '_invergis_seo_title', true );
		if ( $custom_title ) {
			$title = $custom_title;
		}
	}

	echo "\n<!-- " . esc_html__( 'Invergis SEO', 'invergis' ) . " -->\n";

	if ( $description ) {
		printf( '<meta name="description" content="%s">' . "\n", esc_attr( $description ) );
	}

	if ( is_singular() && get_post_meta( get_the_ID(), '_invergis_seo_noindex', true ) ) {
		echo '<meta name="robots" content="noindex,follow">' . "\n";
	}

	$canonical = invergis_canonical_url();
	if ( $canonical ) {
		printf( '<link rel="canonical" href="%s">' . "\n", esc_url( $canonical ) );
	}

	printf( '<meta property="og:type" content="%s">' . "\n", esc_attr( is_singular( array( 'insight', 'post', 'case_study' ) ) ? 'article' : 'website' ) );
	printf( '<meta property="og:site_name" content="%s">' . "\n", esc_attr( get_bloginfo( 'name' ) ) );
	printf( '<meta property="og:title" content="%s">' . "\n", esc_attr( $title ) );
	printf( '<meta property="og:locale" content="%s">' . "\n", esc_attr( get_locale() ) );

	if ( $description ) {
		printf( '<meta property="og:description" content="%s">' . "\n", esc_attr( $description ) );
	}
	if ( $canonical ) {
		printf( '<meta property="og:url" content="%s">' . "\n", esc_url( $canonical ) );
	}
	if ( $image ) {
		printf( '<meta property="og:image" content="%s">' . "\n", esc_url( $image ) );
		printf( '<meta property="og:image:alt" content="%s">' . "\n", esc_attr( $title ) );
	}

	if ( is_singular( array( 'insight', 'post', 'case_study' ) ) ) {
		printf( '<meta property="article:published_time" content="%s">' . "\n", esc_attr( get_the_date( DATE_W3C ) ) );
		printf( '<meta property="article:modified_time" content="%s">' . "\n", esc_attr( get_the_modified_date( DATE_W3C ) ) );
	}

	printf( '<meta name="twitter:card" content="%s">' . "\n", $image ? 'summary_large_image' : 'summary' );
	printf( '<meta name="twitter:title" content="%s">' . "\n", esc_attr( $title ) );

	if ( $description ) {
		printf( '<meta name="twitter:description" content="%s">' . "\n", esc_attr( $description ) );
	}
	if ( $image ) {
		printf( '<meta name="twitter:image" content="%s">' . "\n", esc_url( $image ) );
	}

	$handle = invergis_mod( 'seo_twitter', '' );
	if ( $handle ) {
		printf( '<meta name="twitter:site" content="@%s">' . "\n", esc_attr( ltrim( $handle, '@' ) ) );
	}
}
add_action( 'wp_head', 'invergis_head_meta', 2 );

/**
 * The canonical URL for the current view.
 *
 * @return string
 */
function invergis_canonical_url() {
	if ( is_singular() ) {
		return (string) get_permalink();
	}

	if ( is_post_type_archive() ) {
		return (string) get_post_type_archive_link( get_query_var( 'post_type' ) );
	}

	if ( is_tax() || is_category() || is_tag() ) {
		$term = get_queried_object();

		return ( $term instanceof WP_Term ) ? (string) get_term_link( $term ) : '';
	}

	if ( is_front_page() ) {
		return home_url( '/' );
	}

	if ( is_home() ) {
		return (string) get_permalink( (int) get_option( 'page_for_posts' ) );
	}

	return '';
}

/**
 * Emit the JSON-LD graph for the current view.
 */
function invergis_schema() {
	if ( ! invergis_seo_enabled() ) {
		return;
	}

	$graph = array( invergis_organization_schema(), invergis_website_schema() );

	$breadcrumbs = invergis_breadcrumb_schema();
	if ( $breadcrumbs ) {
		$graph[] = $breadcrumbs;
	}

	if ( is_singular( 'service' ) ) {
		$graph[] = invergis_service_schema();
	} elseif ( is_singular( array( 'insight', 'post', 'case_study' ) ) ) {
		$graph[] = invergis_article_schema();
	} elseif ( is_singular( 'job' ) ) {
		$graph[] = invergis_job_schema();
	}

	$payload = array(
		'@context' => 'https://schema.org',
		'@graph'   => array_values( array_filter( $graph ) ),
	);

	printf(
		'<script type="application/ld+json">%s</script>' . "\n",
		wp_json_encode( $payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE )
	);
}
add_action( 'wp_head', 'invergis_schema', 5 );

/**
 * Organization (or LocalBusiness) node.
 *
 * @return array
 */
function invergis_organization_schema() {
	$logo_id = (int) get_theme_mod( 'custom_logo' );
	$type    = invergis_mod( 'is_local_business', false ) ? 'ProfessionalService' : 'Organization';

	$node = array(
		'@type'       => $type,
		'@id'         => home_url( '/#organization' ),
		'name'        => invergis_company_name(),
		'url'         => home_url( '/' ),
		'description' => invergis_mod( 'company_summary', get_bloginfo( 'description' ) ),
	);

	if ( $logo_id ) {
		$node['logo'] = array(
			'@type' => 'ImageObject',
			'url'   => wp_get_attachment_image_url( $logo_id, 'full' ),
		);
	}

	$phone = invergis_mod( 'phone', '' );
	$email = invergis_mod( 'email', '' );

	if ( $phone || $email ) {
		$contact = array(
			'@type'       => 'ContactPoint',
			'contactType' => 'sales',
		);
		if ( $phone ) {
			$contact['telephone'] = $phone;
		}
		if ( $email ) {
			$contact['email'] = $email;
		}
		$node['contactPoint'] = array( $contact );
	}

	/*
	 * One office emits a single PostalAddress, as it always has; two emit a
	 * list, which is what schema.org expects of an organization with more than
	 * one address. The street keeps its own line breaks out of the JSON.
	 */
	$addresses = array();
	foreach ( invergis_offices() as $office ) {
		$lines = preg_split( '/\R/u', trim( $office['address'] ) );

		/*
		 * The address block is written for a reader, so it repeats the city and
		 * country that have fields of their own. Where those fields are filled,
		 * only the first line is the street; where they are not, the whole block
		 * is, which is what this emitted before offices had separate fields.
		 */
		$street = $office['locality'] ? $lines[0] : implode( ', ', $lines );

		$addresses[] = array_filter(
			array(
				'@type'           => 'PostalAddress',
				'streetAddress'   => trim( $street ),
				'addressLocality' => $office['locality'],
				'addressRegion'   => $office['region'],
				'postalCode'      => $office['postal'],
				'addressCountry'  => $office['country'],
			)
		);
	}

	if ( 1 === count( $addresses ) ) {
		$node['address'] = $addresses[0];
	} elseif ( $addresses ) {
		$node['address'] = $addresses;
	}

	$profiles = array();
	foreach ( array( 'linkedin', 'x', 'youtube', 'facebook' ) as $network ) {
		$url = invergis_mod( 'social_' . $network, '' );
		if ( $url ) {
			$profiles[] = $url;
		}
	}
	if ( $profiles ) {
		$node['sameAs'] = $profiles;
	}

	return $node;
}

/**
 * WebSite node with the search action.
 *
 * @return array
 */
function invergis_website_schema() {
	return array(
		'@type'           => 'WebSite',
		'@id'             => home_url( '/#website' ),
		'url'             => home_url( '/' ),
		'name'            => get_bloginfo( 'name' ),
		'publisher'       => array( '@id' => home_url( '/#organization' ) ),
		'inLanguage'      => get_bloginfo( 'language' ),
		'potentialAction' => array(
			'@type'       => 'SearchAction',
			'target'      => array(
				'@type'       => 'EntryPoint',
				'urlTemplate' => home_url( '/?s={search_term_string}' ),
			),
			'query-input' => 'required name=search_term_string',
		),
	);
}

/**
 * BreadcrumbList node mirroring the visual trail.
 *
 * @return array|null
 */
function invergis_breadcrumb_schema() {
	$items = invergis_breadcrumb_items();

	if ( count( $items ) < 2 ) {
		return null;
	}

	$elements = array();
	foreach ( $items as $index => $item ) {
		$element = array(
			'@type'    => 'ListItem',
			'position' => $index + 1,
			'name'     => $item['label'],
		);
		if ( $item['url'] ) {
			$element['item'] = $item['url'];
		}
		$elements[] = $element;
	}

	return array(
		'@type'           => 'BreadcrumbList',
		'itemListElement' => $elements,
	);
}

/**
 * Service node for a single service page.
 *
 * @return array
 */
function invergis_service_schema() {
	$record = invergis_current_record();

	$node = array(
		'@type'       => 'Service',
		'name'        => get_the_title(),
		'description' => invergis_meta_description(),
		'url'         => get_permalink(),
		'provider'    => array( '@id' => home_url( '/#organization' ) ),
		'serviceType' => get_the_title(),
	);

	if ( $record && $record['capabilities'] ) {
		$offers = array();
		foreach ( $record['capabilities'] as $capability ) {
			$offers[] = array(
				'@type'       => 'Offer',
				'itemOffered' => array(
					'@type' => 'Service',
					'name'  => $capability,
				),
			);
		}

		$node['hasOfferCatalog'] = array(
			'@type'           => 'OfferCatalog',
			'name'            => get_the_title(),
			'itemListElement' => $offers,
		);
	}

	return $node;
}

/**
 * Article node for insights, posts and case studies.
 *
 * @return array
 */
function invergis_article_schema() {
	$node = array(
		'@type'            => 'Article',
		'headline'         => get_the_title(),
		'description'      => invergis_meta_description(),
		'datePublished'    => get_the_date( DATE_W3C ),
		'dateModified'     => get_the_modified_date( DATE_W3C ),
		'mainEntityOfPage' => get_permalink(),
		'publisher'        => array( '@id' => home_url( '/#organization' ) ),
		'author'           => array(
			'@type' => 'Person',
			'name'  => get_the_author_meta( 'display_name', (int) get_post_field( 'post_author', get_the_ID() ) ),
		),
	);

	$image = invergis_share_image();
	if ( $image ) {
		$node['image'] = $image;
	}

	return $node;
}

/**
 * JobPosting node for a single vacancy.
 *
 * @return array
 */
function invergis_job_schema() {
	$job = invergis_get_job( get_the_ID() );

	$node = array(
		'@type'          => 'JobPosting',
		'title'          => get_the_title(),
		'description'    => wp_strip_all_tags( get_the_content() ),
		'datePosted'     => get_the_date( DATE_W3C ),
		'employmentType' => strtoupper( str_replace( '-', '_', $job['employment_type'] ) ),
		'hiringOrganization' => array(
			'@type' => 'Organization',
			'name'  => invergis_company_name(),
			'sameAs'=> home_url( '/' ),
		),
	);

	if ( $job['location'] ) {
		$node['jobLocation'] = array(
			'@type'   => 'Place',
			'address' => array(
				'@type'           => 'PostalAddress',
				'addressLocality' => $job['location'],
			),
		);
	}

	if ( $job['skills'] ) {
		$node['skills'] = implode( ', ', $job['skills'] );
	}

	if ( $job['experience'] ) {
		$node['experienceRequirements'] = $job['experience'];
	}

	return $node;
}

/**
 * Point crawlers at the core XML sitemap from robots.txt.
 *
 * @param string $output Existing robots.txt body.
 * @param bool   $public Whether the site is indexable.
 * @return string
 */
function invergis_robots_txt( $output, $public ) {
	if ( ! $public ) {
		return $output;
	}

	$output .= "\nDisallow: /wp-admin/\n";
	$output .= "Allow: /wp-admin/admin-ajax.php\n";
	$output .= "\nSitemap: " . esc_url( home_url( '/wp-sitemap.xml' ) ) . "\n";

	return $output;
}
add_filter( 'robots_txt', 'invergis_robots_txt', 10, 2 );

/**
 * Keep private inquiry records out of the core XML sitemap.
 *
 * @param array $post_types Post types included in the sitemap.
 * @return array
 */
function invergis_sitemap_post_types( $post_types ) {
	unset( $post_types['inquiry'] );

	return $post_types;
}
add_filter( 'wp_sitemaps_post_types', 'invergis_sitemap_post_types' );
