<?php
/**
 * Shared presentation helpers.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Default values for Customizer settings.
 *
 * This is the single source of truth: the Customizer registers its controls
 * from it and templates read through it, so a setting can never render blank in
 * a template while showing a default in wp-admin.
 *
 * @return array<string,mixed>
 */
function invergis_setting_defaults() {
	static $defaults = null;

	if ( null !== $defaults ) {
		return $defaults;
	}

	$defaults = array(
		// Brand.
		'color_primary'        => '#0E65A7',
		'color_dark'           => '#071F3D',
		'font_family'          => 'poppins',
		'font_heading'         => 'poppins',

		// Company.
		'company_summary'      => __( 'An enterprise technology consulting and digital solutions company helping organizations modernize, operate and grow.', 'invergis' ),

		// Offices. The first is the registered address and the one that carries
		// the Organization schema's locality; both render wherever the theme
		// shows contact details. Clearing an address drops that office.
		'address_label'        => __( 'United States', 'invergis' ),
		'address'              => "600 Eagleview Blvd #300\nExton, PA 19341\nUnited States",
		'address_locality'     => 'Exton',
		'address_region'       => 'PA',
		'address_postal'       => '19341',
		'address_country'      => 'US',
		'address_2_label'      => __( 'India', 'invergis' ),
		'address_2'            => "Aurobindo Galaxy, Hyderabad Knowledge City\nHyderabad, Telangana – 500081\nIndia",
		'address_2_locality'   => 'Hyderabad',
		'address_2_region'     => 'Telangana',
		'address_2_postal'     => '500081',
		'address_2_country'    => 'IN',

		// Header and CTAs. The header carries the logo and the navigation only;
		// search and the button are opt-in from the Customizer.
		'cta_label'            => __( "Let's Talk", 'invergis' ),
		'header_search'        => false,
		'header_cta'           => false,
		'header_transparent'   => false,

		// Mega menu.
		'mega_heading'         => __( 'What we do', 'invergis' ),
		'mega_description'     => __( 'End-to-End Technology Solutions', 'invergis' ),
		'mega_cta_label'       => __( 'Explore all services', 'invergis' ),
		'mega_text'            => __( 'Nine connected practices, delivered by one accountable team — from strategy through build, run and continuous improvement.', 'invergis' ),
		'mega_ind_heading'     => __( 'Industries', 'invergis' ),
		'mega_ind_description' => __( 'Sector context, built into the architecture', 'invergis' ),
		'mega_ind_cta_label'   => __( 'Explore all industries', 'invergis' ),
		'mega_ind_text'        => __( 'Sector context changes what good architecture looks like. We bring the patterns, constraints and regulatory realities of yours.', 'invergis' ),
		// Nine fills the panel's three columns evenly; the tenth service is
		// reached through "Explore all services".
		'mega_limit'           => 9,
		'mega_ind_limit'       => 0,
		'mega_about_heading'   => __( 'Who we are', 'invergis' ),
		'mega_about_text'      => __( 'Built around delivery, not slideware.', 'invergis' ),
		'mega_about_cta_label' => __( 'Learn more', 'invergis' ),
		'mega_insight'         => 0,
		'mega_promo_eyebrow'   => __( 'Your Success', 'invergis' ),
		'mega_promo_heading'   => __( 'Accelerating what’s next — together', 'invergis' ),
		'mega_promo_text'      => __( 'Technology. Talent. Expertise. One partner.', 'invergis' ),
		'mega_promo_cta_label' => __( 'Learn more about our services', 'invergis' ),

		// Homepage.
		'hero_eyebrow'         => __( 'Enterprise Technology Partner', 'invergis' ),
		'hero_title'           => __( 'Transforming Businesses Through Technology, Innovation & Intelligence', 'invergis' ),
		'hero_text'            => __( 'We help organizations accelerate digital transformation through AI, cloud, data, digital engineering, enterprise solutions, and technology consulting.', 'invergis' ),
		'intro_heading'        => __( 'Technology That Moves Your Business Forward', 'invergis' ),
		'intro_text'           => __( 'We are a technology consulting and digital solutions company helping organizations modernize their businesses, optimize operations, and create meaningful digital experiences. Our expertise spans artificial intelligence, cloud, data, digital engineering, enterprise applications, managed IT services, and technology consulting.', 'invergis' ),
		'services_heading'     => __( 'End-to-End Technology Solutions', 'invergis' ),
		'services_overview'    => __( 'Ten practices, run by one accountable team. We start from the economics and the constraints that are real, agree the outcome success will be measured against, then ship in slices that prove it — strategy, architecture and engineering under the same roof, with the people who build it staying to run it.', 'invergis' ),
		'industries_overview'  => __( 'Sector context changes what good architecture looks like. The regulation you answer to, the systems you inherited and the pace your market moves at are what a design has to hold. We bring the patterns and the constraints of yours, so the work starts from where you already are.', 'invergis' ),
		// The pipe marks where the accent colour takes over, as it does on the
		// Why Us heading: the editor controls the break, not a word count.
		'ai_heading'           => __( "Build What's Next With|AI", 'invergis' ),
		// Shipped with the theme; replace it in the Customizer with your own.
		'ai_image'             => INVERGIS_URI . 'assets/images/ai-hub.svg',
		'ai_text'              => __( 'From strategy and experimentation to enterprise-scale implementation, we help organizations turn AI into measurable business outcomes.', 'invergis' ),
		// A pipe marks where the accent colour takes over. No pipe, one colour.
		'why_heading'          => __( 'Why Organizations|Choose Us', 'invergis' ),
		'why_text'             => __( 'We combine deep technical expertise, a business-first mindset and a commitment to long-term partnerships to help you achieve more.', 'invergis' ),
		// Shipped with the theme; replace it in the Customizer with your own.
		'why_image'            => INVERGIS_URI . 'assets/images/why.svg',
		'capabilities_heading' => __( "Technology Built for What's Next", 'invergis' ),
		// The display word on the split panel, set against the heading beside it.
		'industries_display'   => __( 'Industries', 'invergis' ),
		'industries_heading'   => __( 'Technology Solutions Built for Your Industry', 'invergis' ),
		'industries_image'     => INVERGIS_URI . 'assets/images/industries.svg',
		'approach_heading'     => __( 'Our Approach', 'invergis' ),
		'approach_image'       => INVERGIS_URI . 'assets/images/approach.svg',

		// About page.
		'about_heading'        => __( 'Built around delivery, not slideware', 'invergis' ),
		'about_values_heading' => __( 'What we are held to', 'invergis' ),
		'about_culture_heading' => __( 'How we work with each other', 'invergis' ),
		// A drawing of its own rather than the Why Us one: both sit on the
		// About page, and the same image twice would read as a mistake.
		'about_story_image'    => INVERGIS_URI . 'assets/images/story.svg',
		// Vision and Mission is a dark section, so this one is drawn for navy
		// rather than for white. Swapping in a light image will look wrong.
		'about_purpose_image'  => INVERGIS_URI . 'assets/images/purpose.svg',
		'about_values_image'   => INVERGIS_URI . 'assets/images/values.svg',
		'about_culture_image'  => INVERGIS_URI . 'assets/images/culture.svg',
		'about_approach_image' => INVERGIS_URI . 'assets/images/approach.svg',

		// Careers page. The Why Us section runs there too, addressed to the
		// person reading it rather than to a buyer.
		'careers_why_heading'  => __( 'Why Engineers|Build Here', 'invergis' ),
		'careers_why_text'     => __( 'The work is client systems in production, owned by the people who build them. What that asks of you, and what you get back for it, is below.', 'invergis' ),
		'insights_heading'     => __( 'Insights & Perspectives', 'invergis' ),
		'cta_heading'          => __( 'Ready to Move Your Technology Forward?', 'invergis' ),
		'cta_text'             => __( 'Tell us where you are and where you need to get to. We will bring the architecture, the engineering and the delivery discipline.', 'invergis' ),

		// Which homepage sections are on. The Customizer checkboxes and the
		// front page both read these, so the box and the page agree.
		'show_hero_pillars'    => false,
		'show_capabilities'    => false,
		'show_intro'           => true,
		'show_services'        => true,
		'show_ai'              => true,
		'show_why'             => true,
		'show_digital'         => true,
		'show_industries'      => true,
		'show_approach'        => true,
		'show_insights'        => true,
		'show_contact'         => true,

		// Form and footer.
		'form_success'         => __( 'Thank you — your inquiry has reached our team. A consultant will respond within one business day.', 'invergis' ),
		'footer_copyright'     => __( '© %year% %company%. All Rights Reserved.', 'invergis' ),
		'footer_cta_heading'   => __( 'Start a conversation', 'invergis' ),
	);

	/**
	 * Filter the theme's setting defaults.
	 *
	 * @param array $defaults Setting key to default value.
	 */
	$defaults = apply_filters( 'invergis_setting_defaults', $defaults );

	return $defaults;
}

/**
 * The default for one setting.
 *
 * @param string $key      Setting key without the `invergis_` prefix.
 * @param mixed  $fallback Value to use when the key has no registered default.
 * @return mixed
 */
function invergis_setting_default( $key, $fallback = '' ) {
	$defaults = invergis_setting_defaults();

	return array_key_exists( $key, $defaults ) ? $defaults[ $key ] : $fallback;
}

/**
 * Read a theme mod, falling back to the registered default when it is unset or
 * has been cleared to an empty string.
 *
 * @param string $key     Setting key without the `invergis_` prefix.
 * @param mixed  $default Explicit fallback. Omit to use the registered default.
 * @return mixed
 */
function invergis_mod( $key, $default = null ) {
	if ( null === $default ) {
		$default = invergis_setting_default( $key );
	}

	$value = get_theme_mod( 'invergis_' . $key, $default );

	if ( is_string( $value ) && '' === trim( $value ) ) {
		return $default;
	}

	return $value;
}

/**
 * The company name used in the footer, schema and page titles.
 *
 * @return string
 */
function invergis_company_name() {
	$legal = invergis_mod( 'legal_name', '' );

	return $legal ? $legal : get_bloginfo( 'name' );
}

/**
 * Destination of the primary "Let's Talk" call to action.
 *
 * @return string
 */
function invergis_cta_url() {
	$url = invergis_mod( 'cta_url', '' );

	if ( $url ) {
		return $url;
	}

	$page = get_page_by_path( 'contact' );

	return $page ? get_permalink( $page ) : home_url( '/contact/' );
}

/**
 * Destination of the "Explore Our Services" call to action.
 *
 * @return string
 */
function invergis_services_url() {
	$url = invergis_mod( 'services_url', '' );

	if ( $url ) {
		return $url;
	}

	$archive = get_post_type_archive_link( 'service' );

	return $archive ? $archive : home_url( '/services/' );
}

/**
 * The label used on the primary call to action.
 *
 * @return string
 */
function invergis_cta_label() {
	return invergis_mod( 'cta_label', __( "Let's Talk", 'invergis' ) );
}

/**
 * Render a themed link or button.
 *
 * @param string $label Visible label.
 * @param string $url   Destination.
 * @param array  $args  style: primary|secondary|ghost|link|light; icon: bool;
 *                      class: extra classes; attrs: extra HTML attributes;
 *                      sr_suffix: screen-reader-only context appended to the label.
 */
function invergis_button( $label, $url, $args = array() ) {
	$args = wp_parse_args(
		$args,
		array(
			'style'     => 'primary',
			'icon'      => true,
			'class'     => '',
			'attrs'     => array(),
			'sr_suffix' => '',
		)
	);

	$classes = 'btn btn--' . sanitize_html_class( $args['style'] );
	if ( $args['class'] ) {
		$classes .= ' ' . $args['class'];
	}

	$attributes = '';
	foreach ( $args['attrs'] as $name => $value ) {
		$attributes .= sprintf( ' %s="%s"', esc_attr( $name ), esc_attr( $value ) );
	}

	printf(
		'<a class="%1$s" href="%2$s"%3$s>%4$s%5$s%6$s</a>',
		esc_attr( $classes ),
		esc_url( $url ),
		$attributes, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above.
		esc_html( $label ),
		$args['sr_suffix'] ? '<span class="screen-reader-text"> ' . esc_html( $args['sr_suffix'] ) . '</span>' : '',
		$args['icon'] ? invergis_get_icon( 'arrow-right', array( 'size' => 18, 'class' => 'btn__icon' ) ) : ''
	);
}

/**
 * Render a section header (eyebrow, heading, optional lead and link).
 *
 * @param array $args eyebrow, heading, text, align, level, link_label, link_url, class.
 */
function invergis_section_header( $args = array() ) {
	$args = wp_parse_args(
		$args,
		array(
			'eyebrow'    => '',
			'heading'    => '',
			'text'       => '',
			'align'      => 'left',
			'level'      => 2,
			'link_label' => '',
			'link_url'   => '',
			'link_style' => 'link',
			'layout'     => 'stack',
			'class'      => '',
			'invert'     => false,
		)
	);

	if ( ! $args['heading'] && ! $args['eyebrow'] ) {
		return;
	}

	$level   = max( 2, min( 4, (int) $args['level'] ) );
	$classes = array( 'section-header', 'section-header--' . sanitize_html_class( $args['align'] ) );

	// The split layout sets the copy against a call to action on the same line,
	// rather than stacking the link beneath the paragraph.
	if ( 'split' === $args['layout'] ) {
		$classes[] = 'section-header--split';
	}
	if ( $args['invert'] ) {
		$classes[] = 'section-header--invert';
	}
	if ( $args['class'] ) {
		$classes[] = $args['class'];
	}

	$has_link = $args['link_label'] && $args['link_url'];
	?>
	<div class="<?php echo esc_attr( implode( ' ', $classes ) ); ?>" data-reveal>
		<div class="section-header__copy">
			<?php if ( $args['eyebrow'] ) : ?>
				<p class="section-header__eyebrow"><?php echo esc_html( $args['eyebrow'] ); ?></p>
			<?php endif; ?>

			<?php if ( $args['heading'] ) : ?>
				<?php printf( '<h%1$d class="section-header__heading">%2$s</h%1$d>', $level, esc_html( $args['heading'] ) ); ?>
			<?php endif; ?>

			<?php if ( $args['text'] ) : ?>
				<p class="section-header__text"><?php echo esc_html( $args['text'] ); ?></p>
			<?php endif; ?>

			<?php if ( $has_link && 'split' !== $args['layout'] ) : ?>
				<p class="section-header__link">
					<?php invergis_button( $args['link_label'], $args['link_url'], array( 'style' => $args['link_style'] ) ); ?>
				</p>
			<?php endif; ?>
		</div>

		<?php if ( $has_link && 'split' === $args['layout'] ) : ?>
			<div class="section-header__action">
				<?php invergis_button( $args['link_label'], $args['link_url'], array( 'style' => $args['link_style'] ) ); ?>
			</div>
		<?php endif; ?>
	</div>
	<?php
}

/**
 * Render a dark page hero used by service, industry and archive templates.
 *
 * @param array $args eyebrow, title, text, primary_label, primary_url,
 *                    secondary_label, secondary_url, breadcrumbs (bool).
 */
function invergis_page_hero( $args = array() ) {
	$args = wp_parse_args(
		$args,
		array(
			'eyebrow'         => '',
			'title'           => '',
			'text'            => '',
			'primary_label'   => invergis_cta_label(),
			'primary_url'     => invergis_cta_url(),
			'secondary_label' => '',
			'secondary_url'   => '',
			'breadcrumbs'     => true,
			'modifier'        => '',
		)
	);
	?>
	<section class="page-hero<?php echo $args['modifier'] ? ' page-hero--' . esc_attr( $args['modifier'] ) : ''; ?>">
		<div class="page-hero__grid" aria-hidden="true"></div>
		<div class="container">
			<?php
			if ( $args['breadcrumbs'] ) {
				invergis_breadcrumbs();
			}
			?>
			<div class="page-hero__body">
				<?php if ( $args['eyebrow'] ) : ?>
					<p class="page-hero__eyebrow"><?php echo esc_html( $args['eyebrow'] ); ?></p>
				<?php endif; ?>

				<h1 class="page-hero__title"><?php echo esc_html( $args['title'] ); ?></h1>

				<?php if ( $args['text'] ) : ?>
					<p class="page-hero__text"><?php echo esc_html( $args['text'] ); ?></p>
				<?php endif; ?>

				<?php if ( $args['primary_label'] || $args['secondary_label'] ) : ?>
					<div class="page-hero__actions">
						<?php
						if ( $args['primary_label'] ) {
							invergis_button( $args['primary_label'], $args['primary_url'], array( 'style' => 'primary' ) );
						}
						if ( $args['secondary_label'] ) {
							invergis_button( $args['secondary_label'], $args['secondary_url'], array( 'style' => 'ghost' ) );
						}
						?>
					</div>
				<?php endif; ?>
			</div>
		</div>
	</section>
	<?php
}

/**
 * Accessible breadcrumb trail. Matching JSON-LD is emitted from inc/seo.php.
 */
function invergis_breadcrumbs() {
	if ( is_front_page() ) {
		return;
	}

	$items = invergis_breadcrumb_items();

	if ( count( $items ) < 2 ) {
		return;
	}
	?>
	<nav class="breadcrumbs" aria-label="<?php esc_attr_e( 'Breadcrumb', 'invergis' ); ?>">
		<ol class="breadcrumbs__list">
			<?php foreach ( $items as $index => $item ) : ?>
				<li class="breadcrumbs__item">
					<?php if ( $item['url'] && $index < count( $items ) - 1 ) : ?>
						<a href="<?php echo esc_url( $item['url'] ); ?>"><?php echo esc_html( $item['label'] ); ?></a>
						<?php invergis_icon( 'chevron-right', array( 'size' => 14, 'class' => 'breadcrumbs__sep' ) ); ?>
					<?php else : ?>
						<span aria-current="page"><?php echo esc_html( $item['label'] ); ?></span>
					<?php endif; ?>
				</li>
			<?php endforeach; ?>
		</ol>
	</nav>
	<?php
}

/**
 * The URL of one of the pages that sit under Who We Are.
 *
 * Looks for the page as a child of About first, then at the site root, so a
 * client who moves it out of the hierarchy does not break the links to it.
 * Returns an empty string when the page is missing or unpublished, which is
 * how the sections that link to it know to say nothing.
 *
 * @param string $slug Page slug, e.g. `our-approach`.
 * @return string
 */
function invergis_about_subpage_url( $slug ) {
	$slug = sanitize_title( $slug );

	if ( ! $slug ) {
		return '';
	}

	$page = get_page_by_path( 'about/' . $slug );

	if ( ! $page ) {
		$page = get_page_by_path( $slug );
	}

	if ( ! $page || 'publish' !== $page->post_status ) {
		return '';
	}

	return (string) get_permalink( $page );
}

/**
 * Build the breadcrumb trail for the current view.
 *
 * @return array<int,array{label:string,url:string}>
 */
function invergis_breadcrumb_items() {
	$items = array(
		array(
			'label' => __( 'Home', 'invergis' ),
			'url'   => home_url( '/' ),
		),
	);

	if ( is_singular() ) {
		$post_type = get_post_type();

		// A capability sits under its service, which sits under the services
		// archive — the trail should say so rather than jumping from Home.
		if ( 'capability' === $post_type ) {
			$archive = get_post_type_archive_link( 'service' );

			if ( $archive ) {
				$object = get_post_type_object( 'service' );
				$items[] = array( 'label' => $object->labels->name, 'url' => $archive );
			}

			$service = invergis_capability_service( get_the_ID() );

			if ( $service ) {
				$items[] = array( 'label' => $service['title'], 'url' => $service['url'] );
			}

			$items[] = array( 'label' => get_the_title(), 'url' => get_permalink() );

			return $items;
		}

		if ( 'page' !== $post_type && 'post' !== $post_type ) {
			$object  = get_post_type_object( $post_type );
			$archive = get_post_type_archive_link( $post_type );
			if ( $object && $archive ) {
				$items[] = array(
					'label' => $object->labels->name,
					'url'   => $archive,
				);
			}
		} elseif ( 'page' === $post_type ) {
			foreach ( array_reverse( get_post_ancestors( get_the_ID() ) ) as $ancestor ) {
				$items[] = array(
					'label' => get_the_title( $ancestor ),
					'url'   => get_permalink( $ancestor ),
				);
			}
		}

		$items[] = array(
			'label' => get_the_title(),
			'url'   => get_permalink(),
		);
	} elseif ( is_post_type_archive() ) {
		$items[] = array(
			'label' => post_type_archive_title( '', false ),
			'url'   => '',
		);
	} elseif ( is_tax() || is_category() || is_tag() ) {
		$term = get_queried_object();
		if ( $term instanceof WP_Term ) {
			$taxonomy = get_taxonomy( $term->taxonomy );
			if ( $taxonomy && ! empty( $taxonomy->object_type[0] ) ) {
				$archive = get_post_type_archive_link( $taxonomy->object_type[0] );
				if ( $archive ) {
					$object  = get_post_type_object( $taxonomy->object_type[0] );
					$items[] = array( 'label' => $object->labels->name, 'url' => $archive );
				}
			}
			$items[] = array( 'label' => $term->name, 'url' => '' );
		}
	} elseif ( is_search() ) {
		$items[] = array( 'label' => __( 'Search results', 'invergis' ), 'url' => '' );
	} elseif ( is_404() ) {
		$items[] = array( 'label' => __( 'Page not found', 'invergis' ), 'url' => '' );
	} elseif ( is_home() ) {
		$items[] = array( 'label' => get_the_title( (int) get_option( 'page_for_posts' ) ), 'url' => '' );
	}

	return $items;
}

/**
 * Post meta line for insights: category, date and reading time.
 */
function invergis_insight_meta() {
	$terms = get_the_terms( get_the_ID(), 'insight_category' );
	?>
	<p class="entry-meta">
		<?php if ( $terms && ! is_wp_error( $terms ) ) : ?>
			<a class="entry-meta__category" href="<?php echo esc_url( get_term_link( $terms[0] ) ); ?>"><?php echo esc_html( $terms[0]->name ); ?></a>
		<?php endif; ?>
		<time class="entry-meta__date" datetime="<?php echo esc_attr( get_the_date( DATE_W3C ) ); ?>"><?php echo esc_html( get_the_date() ); ?></time>
		<span class="entry-meta__reading"><?php echo esc_html( invergis_reading_time( get_the_ID() ) ); ?></span>
	</p>
	<?php
}

/**
 * Estimated reading time for a post.
 *
 * @param int $post_id Post ID.
 * @return string
 */
function invergis_reading_time( $post_id ) {
	$words   = str_word_count( wp_strip_all_tags( (string) get_post_field( 'post_content', $post_id ) ) );
	$minutes = max( 1, (int) ceil( $words / 220 ) );

	/* translators: %d: estimated reading time in minutes. */
	return sprintf( _n( '%d min read', '%d min read', $minutes, 'invergis' ), $minutes );
}

/**
 * Numbered pagination shared by every archive.
 */
function invergis_pagination() {
	$links = paginate_links(
		array(
			'type'      => 'array',
			'mid_size'  => 1,
			'prev_text' => invergis_get_icon( 'chevron-right', array( 'size' => 16, 'class' => 'is-flipped' ) ) . '<span class="screen-reader-text">' . esc_html__( 'Previous page', 'invergis' ) . '</span>',
			'next_text' => '<span class="screen-reader-text">' . esc_html__( 'Next page', 'invergis' ) . '</span>' . invergis_get_icon( 'chevron-right', array( 'size' => 16 ) ),
		)
	);

	if ( empty( $links ) ) {
		return;
	}
	?>
	<nav class="pagination" aria-label="<?php esc_attr_e( 'Pagination', 'invergis' ); ?>">
		<ul class="pagination__list">
			<?php foreach ( $links as $link ) : ?>
				<li class="pagination__item"><?php echo wp_kses_post( $link ); ?></li>
			<?php endforeach; ?>
		</ul>
	</nav>
	<?php
}

/**
 * Social profile links configured in the Customizer.
 *
 * @param string $class Extra wrapper class.
 */
function invergis_social_links( $class = '' ) {
	$networks = array(
		'linkedin' => __( 'LinkedIn', 'invergis' ),
		'x'        => __( 'X', 'invergis' ),
		'youtube'  => __( 'YouTube', 'invergis' ),
		'facebook' => __( 'Facebook', 'invergis' ),
	);

	$links = array();
	foreach ( $networks as $network => $label ) {
		$url = invergis_mod( 'social_' . $network, '' );
		if ( $url ) {
			$links[ $network ] = array( 'url' => $url, 'label' => $label );
		}
	}

	if ( ! $links ) {
		return;
	}
	?>
	<ul class="social-links <?php echo esc_attr( $class ); ?>">
		<?php foreach ( $links as $network => $link ) : ?>
			<li>
				<a href="<?php echo esc_url( $link['url'] ); ?>" rel="noopener noreferrer" target="_blank">
					<?php invergis_icon( $network, array( 'size' => 18 ) ); ?>
					<span class="screen-reader-text">
						<?php
						/* translators: %s: social network name. */
						printf( esc_html__( '%s (opens in a new tab)', 'invergis' ), esc_html( $link['label'] ) );
						?>
					</span>
				</a>
			</li>
		<?php endforeach; ?>
	</ul>
	<?php
}

/**
 * Query related insights, matched on shared categories.
 *
 * No template calls this: the related strip came off the insight page. It
 * stays as the query a child theme or an Elementor widget would want.
 *
 * @param int $post_id Current insight ID.
 * @param int $limit   Number of posts.
 * @return WP_Post[]
 */
function invergis_related_insights( $post_id, $limit = 3 ) {
	$terms    = wp_get_post_terms( $post_id, 'insight_category', array( 'fields' => 'ids' ) );
	$base_args = array(
		'post_type'              => 'insight',
		'post_status'            => 'publish',
		'posts_per_page'         => $limit,
		'post__not_in'           => array( $post_id ),
		'no_found_rows'          => true,
		'ignore_sticky_posts'    => true,
		'update_post_term_cache' => false,
	);

	if ( ! is_wp_error( $terms ) && $terms ) {
		$related = get_posts(
			$base_args + array(
				'tax_query' => array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query -- Bounded, cached lookup.
					array(
						'taxonomy' => 'insight_category',
						'field'    => 'term_id',
						'terms'    => $terms,
					),
				),
			)
		);

		if ( count( $related ) >= $limit ) {
			return $related;
		}
	}

	return get_posts( $base_args );
}

/**
 * The company's offices, in the order they are shown.
 *
 * Built from the two address settings rather than a repeater: two offices is
 * what the company has, and a repeater in the Customizer costs a custom
 * control for no gain here. An office with no street address is dropped, so a
 * site that only fills the first shows one.
 *
 * @return array<int,array<string,string>> label, address, locality, region, postal, country.
 */
function invergis_offices() {
	$offices = array();

	foreach ( array( '', '_2' ) as $suffix ) {
		$address = invergis_mod( 'address' . $suffix );

		if ( ! is_string( $address ) || '' === trim( $address ) ) {
			continue;
		}

		$offices[] = array(
			'label'    => (string) invergis_mod( 'address' . $suffix . '_label' ),
			'address'  => $address,
			'locality' => (string) invergis_mod( 'address' . $suffix . '_locality' ),
			'region'   => (string) invergis_mod( 'address' . $suffix . '_region' ),
			'postal'   => (string) invergis_mod( 'address' . $suffix . '_postal' ),
			'country'  => (string) invergis_mod( 'address' . $suffix . '_country' ),
		);
	}

	/**
	 * Filter the office list.
	 *
	 * @param array $offices Offices, each with label and address.
	 */
	return apply_filters( 'invergis_offices', $offices );
}

/**
 * Format a multi-line address for display.
 *
 * @return string
 */
function invergis_address_html() {
	$address = invergis_mod( 'address' );

	if ( ! $address ) {
		return '';
	}

	return nl2br( esc_html( $address ) );
}

/**
 * Whether a page was built with Elementor.
 *
 * @param int $post_id Page ID.
 * @return bool
 */
function invergis_page_built_with_elementor( $post_id ) {
	if ( ! did_action( 'elementor/loaded' ) ) {
		return false;
	}

	$documents = \Elementor\Plugin::$instance->documents;

	if ( ! $documents ) {
		return false;
	}

	$document = $documents->get( $post_id );

	return $document && $document->is_built_with_elementor();
}

/**
 * Whether a page contains block content worth rendering in place of the
 * theme's own homepage sections.
 *
 * @param int $post_id Page ID.
 * @return bool
 */
function invergis_page_has_blocks( $post_id ) {
	$content = (string) get_post_field( 'post_content', $post_id );

	return has_blocks( $content ) && '' !== trim( wp_strip_all_tags( $content ) );
}

/**
 * Render a responsive, lazy-loaded featured image with a graceful placeholder.
 *
 * @param int    $post_id Post ID.
 * @param string $size    Image size.
 * @param string $icon    Placeholder icon name.
 * @param bool   $eager   Load eagerly (used for above-the-fold images).
 */
function invergis_thumbnail( $post_id, $size = 'invergis-card', $icon = 'ai', $eager = false ) {
	if ( has_post_thumbnail( $post_id ) ) {
		echo get_the_post_thumbnail(
			$post_id,
			$size,
			array(
				'loading'       => $eager ? 'eager' : 'lazy',
				'decoding'      => 'async',
				'fetchpriority' => $eager ? 'high' : 'auto',
				'alt'           => esc_attr( get_the_title( $post_id ) ),
			)
		);

		return;
	}
	?>
	<span class="media-placeholder" aria-hidden="true">
		<?php invergis_icon( $icon, array( 'size' => 44 ) ); ?>
	</span>
	<?php
}

/**
 * Pull a table of contents out of article HTML, giving every heading an id.
 *
 * Elementor and the block editor both emit plain `<h2>`/`<h3>` tags with no
 * anchors, so the ids are added here rather than expected in the content. A
 * heading that already carries an id keeps it — a hand-written anchor someone
 * is linking to must not change.
 *
 * @param string $html Rendered post content.
 * @return array{html:string,items:array<int,array<string,string>>}
 */
function invergis_article_toc( $html ) {
	$items = array();
	$used  = array();

	$html = (string) preg_replace_callback(
		'#<h([23])([^>]*)>(.*?)</h\1>#is',
		static function ( $match ) use ( &$items, &$used ) {
			$level = (int) $match[1];
			$attrs = $match[2];
			$inner = $match[3];
			$text  = trim( wp_strip_all_tags( $inner ) );

			if ( '' === $text ) {
				return $match[0];
			}

			if ( preg_match( '/\bid=["\']([^"\']+)["\']/i', $attrs, $has_id ) ) {
				$id = $has_id[1];
			} else {
				$base = sanitize_title( $text );
				$base = $base ? $base : 'section';
				$id   = $base;
				$n    = 2;

				while ( isset( $used[ $id ] ) ) {
					$id = $base . '-' . $n;
					++$n;
				}

				$attrs .= ' id="' . esc_attr( $id ) . '"';
			}

			$used[ $id ] = true;
			$items[]     = array(
				'id'    => $id,
				'level' => $level,
				'text'  => $text,
			);

			return '<h' . $level . $attrs . '>' . $inner . '</h' . $level . '>';
		},
		$html
	);

	return array( 'html' => $html, 'items' => $items );
}

/**
 * The author an article should be published under.
 *
 * A WordPress install that was never given a display name shows the login —
 * "admin" — which is not a byline. Where the display name is still the login,
 * the company is credited instead.
 *
 * @param int|null $post_id Post ID, or null for the current post.
 * @return array{name:string,role:string,initials:string}
 */
function invergis_article_author( $post_id = null ) {
	$post_id = $post_id ? (int) $post_id : get_the_ID();
	$user_id = (int) get_post_field( 'post_author', $post_id );

	$name  = (string) get_the_author_meta( 'display_name', $user_id );
	$login = (string) get_the_author_meta( 'user_login', $user_id );
	$bio   = (string) get_the_author_meta( 'description', $user_id );

	if ( '' === $name || strtolower( $name ) === strtolower( $login ) ) {
		$name = invergis_company_name();
	}

	$initials = '';
	foreach ( preg_split( '/\s+/', trim( $name ) ) as $word ) {
		if ( '' !== $word ) {
			$initials .= mb_strtoupper( mb_substr( $word, 0, 1 ) );
		}
	}

	$author = array(
		'name'     => $name,
		'role'     => $bio ? wp_trim_words( $bio, 8, '' ) : __( 'Contributor', 'invergis' ),
		'initials' => mb_substr( $initials, 0, 2 ),
	);

	/**
	 * Filter the byline.
	 *
	 * @param array $author  name, role, initials.
	 * @param int   $post_id Post ID.
	 */
	return apply_filters( 'invergis_article_author', $author, $post_id );
}

/**
 * Pick an icon for a capability named only by a string.
 *
 * Capabilities are stored as free text on the service record, so there is no
 * icon to read. The map below matches on what the label says rather than on an
 * exact title, which means a client who renames "Machine Learning" to "ML
 * Engineering" keeps the chip instead of falling back to the generic mark.
 *
 * @param string $label Capability label.
 * @return string Icon name.
 */
function invergis_capability_icon( $label ) {
	$label = strtolower( (string) $label );

	// Ordered: the first match wins, so the more specific phrases come first.
	// "AI Strategy & Consulting" must not be caught by the "ai" fallback, and
	// "Large Language Models" must not be caught by "natural language".
	$map = array(
		'knight'     => array( 'strategy', 'consult', 'advisory', 'roadmap', 'operating model' ),
		'layers'     => array( 'language model', 'llm', 'foundation model', 'retrieval-augmented', 'retrieval' ),
		'sparkle'    => array( 'generative', 'gen ai', 'content', 'synthesis' ),
		'message'    => array( 'natural language', 'nlp', 'conversational', 'assistant', 'chat', 'speech', 'voice' ),
		'bolt'       => array( 'automation', 'automate', 'agentic', 'agent', 'workflow', 'orchestration' ),
		'ai'         => array( 'machine learning', 'deep learning', 'model', 'mlops', 'computer vision', 'neural' ),
		'data'       => array( 'data', 'analytic', 'predictive', 'forecast', 'insight' ),
		'cloud'      => array( 'cloud', 'platform', 'infrastructure' ),
		'security'   => array( 'security', 'governance', 'responsible', 'compliance', 'risk', 'ethic' ),
		'network'    => array( 'integration', 'api', 'pipeline', 'connect' ),
		'product'    => array( 'application', 'product', 'engineering', 'software', 'build' ),
		'experience' => array( 'experience', 'design', 'interface', 'personalis', 'personaliz' ),
	);

	foreach ( $map as $icon => $needles ) {
		foreach ( $needles as $needle ) {
			if ( false !== strpos( $label, $needle ) ) {
				return $icon;
			}
		}
	}

	return 'ai';
}
