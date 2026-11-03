<?php
/**
 * Customizer settings.
 *
 * Everything a client is expected to change without touching code lives here:
 * brand, typography, company details, social profiles, header and footer CTAs,
 * mega-menu copy and every homepage section heading.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Sanitize a checkbox value.
 *
 * @param mixed $value Raw value.
 * @return bool
 */
function invergis_sanitize_checkbox( $value ) {
	return (bool) $value;
}

/**
 * Sanitize a value against a control's registered choices.
 *
 * @param string               $value   Raw value.
 * @param WP_Customize_Setting $setting Setting instance.
 * @return string
 */
function invergis_sanitize_select( $value, $setting ) {
	$control = $setting->manager->get_control( $setting->id );
	$choices = $control ? $control->choices : array();

	return array_key_exists( $value, $choices ) ? $value : $setting->default;
}

/**
 * Register a setting and its control in one call.
 *
 * @param WP_Customize_Manager $wp_customize Customizer manager.
 * @param string               $id           Setting id (without prefix).
 * @param array                $args         Control arguments.
 */
function invergis_add_control( $wp_customize, $id, $args ) {
	$args = wp_parse_args(
		$args,
		array(
			'type'        => 'text',
			'section'     => 'invergis_company',
			'label'       => '',
			'description' => '',
			'default'     => null,
			'choices'     => array(),
			'sanitize'    => null,
			'transport'   => 'refresh',
			'input_attrs' => array(),
		)
	);

	// Defaults come from the shared map unless the caller states one, so the
	// value wp-admin shows and the value a template renders cannot diverge.
	if ( null === $args['default'] ) {
		$args['default'] = invergis_setting_default( $id, '' );
	}

	if ( null === $args['sanitize'] ) {
		switch ( $args['type'] ) {
			case 'checkbox':
				$args['sanitize'] = 'invergis_sanitize_checkbox';
				break;
			case 'textarea':
				$args['sanitize'] = 'wp_kses_post';
				break;
			case 'url':
				$args['sanitize'] = 'esc_url_raw';
				break;
			case 'email':
				$args['sanitize'] = 'sanitize_email';
				break;
			case 'select':
				$args['sanitize'] = 'invergis_sanitize_select';
				break;
			case 'number':
				$args['sanitize'] = 'absint';
				break;
			default:
				$args['sanitize'] = 'sanitize_text_field';
		}
	}

	$setting_id = 'invergis_' . $id;

	$wp_customize->add_setting(
		$setting_id,
		array(
			'default'           => $args['default'],
			'sanitize_callback' => $args['sanitize'],
			'transport'         => $args['transport'],
		)
	);

	$control_args = array(
		'label'       => $args['label'],
		'description' => $args['description'],
		'section'     => $args['section'],
		'type'        => $args['type'],
		'settings'    => $setting_id,
	);

	if ( $args['choices'] ) {
		$control_args['choices'] = $args['choices'];
	}
	if ( $args['input_attrs'] ) {
		$control_args['input_attrs'] = $args['input_attrs'];
	}

	if ( 'color' === $args['type'] ) {
		$wp_customize->add_control( new WP_Customize_Color_Control( $wp_customize, $setting_id, $control_args ) );
	} elseif ( 'image' === $args['type'] ) {
		$control_args['type'] = 'image';
		$wp_customize->add_control( new WP_Customize_Image_Control( $wp_customize, $setting_id, $control_args ) );
	} else {
		$wp_customize->add_control( $setting_id, $control_args );
	}
}

/**
 * Published insights, as choices for the featured-insight control.
 *
 * Zero means "whatever was published most recently", which is the useful
 * default: the menu stays current without anyone revisiting this setting.
 *
 * @return array<int,string>
 */
function invergis_insight_choices() {
	$choices = array( 0 => __( 'Most recent', 'invergis' ) );

	$posts = get_posts(
		array(
			'post_type'        => 'insight',
			'posts_per_page'   => 50,
			'post_status'      => 'publish',
			'orderby'          => 'date',
			'order'            => 'DESC',
			'suppress_filters' => false,
		)
	);

	foreach ( $posts as $post ) {
		$choices[ $post->ID ] = $post->post_title;
	}

	return $choices;
}

/**
 * Build the panel, its sections and every control.
 *
 * @param WP_Customize_Manager $wp_customize Customizer manager.
 */
function invergis_customize_register( $wp_customize ) {
	$wp_customize->get_setting( 'blogname' )->transport        = 'postMessage';
	$wp_customize->get_setting( 'blogdescription' )->transport = 'postMessage';

	$wp_customize->add_panel(
		'invergis_panel',
		array(
			'title'       => __( 'Invergis Theme', 'invergis' ),
			'description' => __( 'Brand, company details, navigation copy and homepage sections.', 'invergis' ),
			'priority'    => 20,
		)
	);

	$sections = array(
		'invergis_brand'     => __( 'Brand & Typography', 'invergis' ),
		'invergis_company'   => __( 'Company Information', 'invergis' ),
		'invergis_social'    => __( 'Social Profiles', 'invergis' ),
		'invergis_header'    => __( 'Header & Calls to Action', 'invergis' ),
		'invergis_mega'      => __( 'Mega Menus', 'invergis' ),
		'invergis_home'      => __( 'Homepage Sections', 'invergis' ),
		'invergis_about'     => __( 'About Page', 'invergis' ),
		'invergis_careers'   => __( 'Careers Page', 'invergis' ),
		'invergis_form'      => __( 'Contact Form', 'invergis' ),
		'invergis_footer'    => __( 'Footer', 'invergis' ),
		'invergis_seo'       => __( 'SEO & Sharing', 'invergis' ),
	);

	$priority = 10;
	foreach ( $sections as $id => $title ) {
		$wp_customize->add_section(
			$id,
			array(
				'title'    => $title,
				'panel'    => 'invergis_panel',
				'priority' => $priority,
			)
		);
		$priority += 10;
	}

	/* --------------------------------------------------------------------- */
	/* Brand & typography                                                     */
	/* --------------------------------------------------------------------- */

	invergis_add_control( $wp_customize, 'color_primary', array(
		'section' => 'invergis_brand',
		'type'    => 'color',
		'label'   => __( 'Primary brand colour', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'color_dark', array(
		'section' => 'invergis_brand',
		'type'    => 'color',
		'label'   => __( 'Dark section colour', 'invergis' ),
	) );

	$invergis_faces = array(
		'inter'   => __( 'Inter (Google Fonts)', 'invergis' ),
		'poppins' => __( 'Poppins (Google Fonts)', 'invergis' ),
		'manrope' => __( 'Manrope (Google Fonts)', 'invergis' ),
		'jakarta' => __( 'Plus Jakarta Sans (Google Fonts)', 'invergis' ),
		'system'  => __( 'System stack (no external request)', 'invergis' ),
	);

	invergis_add_control( $wp_customize, 'font_heading', array(
		'section'     => 'invergis_brand',
		'type'        => 'select',
		'label'       => __( 'Heading typeface', 'invergis' ),
		'description' => __( 'Used for every heading and the large figures. Both faces come in one request, so picking the same one for headings and body costs nothing extra.', 'invergis' ),
		'choices'     => $invergis_faces,
	) );

	invergis_add_control( $wp_customize, 'font_family', array(
		'section'     => 'invergis_brand',
		'type'        => 'select',
		'label'       => __( 'Body typeface', 'invergis' ),
		'description' => __( 'Everything that is not a heading. Choose the system stack for both to remove the Google Fonts request entirely.', 'invergis' ),
		'choices'     => $invergis_faces,
	) );

	invergis_add_control( $wp_customize, 'logo_dark', array(
		'section'     => 'invergis_brand',
		'type'        => 'image',
		'label'       => __( 'Inverted logo (for dark/transparent header)', 'invergis' ),
		'description' => __( 'Optional. Used while the header sits transparently over a dark hero. Falls back to the site logo.', 'invergis' ),
		'sanitize'    => 'esc_url_raw',
	) );

	/* --------------------------------------------------------------------- */
	/* Company information                                                    */
	/* --------------------------------------------------------------------- */

	invergis_add_control( $wp_customize, 'legal_name', array(
		'label'       => __( 'Legal company name', 'invergis' ),
		'description' => __( 'Used in schema markup and the footer copyright. Defaults to the site title.', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'phone', array(
		'label'   => __( 'Phone number', 'invergis' ),
		'default' => '',
	) );

	invergis_add_control( $wp_customize, 'email', array(
		'type'    => 'email',
		'label'   => __( 'Contact email', 'invergis' ),
		'default' => '',
	) );

	invergis_add_control( $wp_customize, 'address_label', array(
		'label'       => __( 'First office: label', 'invergis' ),
		'description' => __( 'Shown above the address, on the contact page and in the footer.', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'address', array(
		'type'        => 'textarea',
		'label'       => __( 'First office: address', 'invergis' ),
		'description' => __( 'One line per line of the address. This is the registered address, and the one Organization schema carries.', 'invergis' ),
		'sanitize'    => 'sanitize_textarea_field',
	) );

	invergis_add_control( $wp_customize, 'address_locality', array( 'label' => __( 'City', 'invergis' ) ) );
	invergis_add_control( $wp_customize, 'address_region', array( 'label' => __( 'State / region', 'invergis' ) ) );
	invergis_add_control( $wp_customize, 'address_postal', array( 'label' => __( 'Postal code', 'invergis' ) ) );
	invergis_add_control( $wp_customize, 'address_country', array( 'label' => __( 'Country code', 'invergis' ) ) );

	invergis_add_control( $wp_customize, 'address_2_label', array(
		'label' => __( 'Second office: label', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'address_2', array(
		'type'        => 'textarea',
		'label'       => __( 'Second office: address', 'invergis' ),
		'description' => __( 'Leave this empty to show one office.', 'invergis' ),
		'sanitize'    => 'sanitize_textarea_field',
	) );

	invergis_add_control( $wp_customize, 'address_2_locality', array( 'label' => __( 'City', 'invergis' ) ) );
	invergis_add_control( $wp_customize, 'address_2_region', array( 'label' => __( 'State / region', 'invergis' ) ) );
	invergis_add_control( $wp_customize, 'address_2_postal', array( 'label' => __( 'Postal code', 'invergis' ) ) );
	invergis_add_control( $wp_customize, 'address_2_country', array( 'label' => __( 'Country code', 'invergis' ) ) );

	invergis_add_control( $wp_customize, 'company_summary', array(
		'type'        => 'textarea',
		'label'       => __( 'Short company description', 'invergis' ),
		'description' => __( 'One or two sentences. Used in the footer and Organization schema.', 'invergis' ),
		'sanitize'    => 'sanitize_textarea_field',
	) );

	invergis_add_control( $wp_customize, 'is_local_business', array(
		'type'        => 'checkbox',
		'label'       => __( 'Publish LocalBusiness schema', 'invergis' ),
		'description' => __( 'Enable only if the company serves clients from a physical, visitable office.', 'invergis' ),
		'default'     => false,
	) );

	/* --------------------------------------------------------------------- */
	/* Social                                                                 */
	/* --------------------------------------------------------------------- */

	foreach ( array(
		'linkedin' => __( 'LinkedIn URL', 'invergis' ),
		'x'        => __( 'X (Twitter) URL', 'invergis' ),
		'youtube'  => __( 'YouTube URL', 'invergis' ),
		'facebook' => __( 'Facebook URL', 'invergis' ),
	) as $network => $label ) {
		invergis_add_control( $wp_customize, 'social_' . $network, array(
			'section' => 'invergis_social',
			'type'    => 'url',
			'label'   => $label,
		) );
	}

	/* --------------------------------------------------------------------- */
	/* Header                                                                 */
	/* --------------------------------------------------------------------- */

	invergis_add_control( $wp_customize, 'cta_label', array(
		'section' => 'invergis_header',
		'label'   => __( 'Header button label', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'cta_url', array(
		'section'     => 'invergis_header',
		'type'        => 'url',
		'label'       => __( 'Header button link', 'invergis' ),
		'description' => __( 'Defaults to /contact/.', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'services_url', array(
		'section'     => 'invergis_header',
		'type'        => 'url',
		'label'       => __( '"Explore Our Services" link', 'invergis' ),
		'description' => __( 'Defaults to the services archive.', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'header_cta', array(
		'section'     => 'invergis_header',
		'type'        => 'checkbox',
		'label'       => __( 'Show the button in the header', 'invergis' ),
		'description' => __( 'Off by default. The same button always appears in the mobile drawer footer only when this is on.', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'header_search', array(
		'section' => 'invergis_header',
		'type'    => 'checkbox',
		'label'   => __( 'Show search in the header', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'header_sticky', array(
		'section' => 'invergis_header',
		'type'    => 'checkbox',
		'label'   => __( 'Sticky header', 'invergis' ),
		'default' => true,
	) );

	invergis_add_control( $wp_customize, 'header_transparent', array(
		'section'     => 'invergis_header',
		'type'        => 'checkbox',
		'label'       => __( 'Transparent header over dark heroes', 'invergis' ),
		'description' => __( 'Off by default: the header is a solid white bar on every page. Turn this on to have it sit transparently over the hero and turn white on scroll.', 'invergis' ),
		'default'     => false,
	) );

	/* --------------------------------------------------------------------- */
	/* Mega menu                                                              */
	/* --------------------------------------------------------------------- */

	invergis_add_control( $wp_customize, 'mega_enabled', array(
		'section'     => 'invergis_mega',
		'type'        => 'checkbox',
		'label'       => __( 'Enable the What We Do mega menu', 'invergis' ),
		'description' => __( 'Applies to any primary-menu item given the "mega-menu" CSS class, and to an item linking to the services archive.', 'invergis' ),
		'default'     => true,
	) );

	invergis_add_control( $wp_customize, 'mega_heading', array(
		'section' => 'invergis_mega',
		'label'   => __( 'Mega menu heading', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'mega_description', array(
		'section'  => 'invergis_mega',
		'type'     => 'textarea',
		'label'    => __( 'Mega menu description', 'invergis' ),
		'sanitize' => 'sanitize_textarea_field',
	) );

	invergis_add_control( $wp_customize, 'mega_text', array(
		'section'  => 'invergis_mega',
		'type'     => 'textarea',
		'label'    => __( 'Mega menu intro paragraph', 'invergis' ),
		'sanitize' => 'sanitize_textarea_field',
	) );

	invergis_add_control( $wp_customize, 'mega_limit', array(
		'section'     => 'invergis_mega',
		'type'        => 'number',
		'label'       => __( 'Services shown in the menu', 'invergis' ),
		'description' => __( 'The panel is three columns, so a count that divides by three fills them evenly. Anything past this number is reached through the "Explore all services" link and still appears on the services page, in the footer and in search. Use 0 to show every service.', 'invergis' ),
		'input_attrs' => array( 'min' => 0, 'step' => 1 ),
	) );

	invergis_add_control( $wp_customize, 'mega_cta_label', array(
		'section' => 'invergis_mega',
		'label'   => __( 'Mega menu link label', 'invergis' ),
	) );

	/* --------------------------------------------------------------------- */
	/* Industries mega menu                                                   */
	/* --------------------------------------------------------------------- */

	invergis_add_control( $wp_customize, 'mega_ind_heading', array(
		'section' => 'invergis_mega',
		'label'   => __( 'Industries menu heading', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'mega_ind_description', array(
		'section'  => 'invergis_mega',
		'type'     => 'textarea',
		'label'    => __( 'Industries menu description', 'invergis' ),
		'sanitize' => 'sanitize_textarea_field',
	) );

	invergis_add_control( $wp_customize, 'mega_ind_text', array(
		'section'  => 'invergis_mega',
		'type'     => 'textarea',
		'label'    => __( 'Industries menu intro paragraph', 'invergis' ),
		'sanitize' => 'sanitize_textarea_field',
	) );

	invergis_add_control( $wp_customize, 'mega_ind_limit', array(
		'section'     => 'invergis_mega',
		'type'        => 'number',
		'label'       => __( 'Industries shown in the menu', 'invergis' ),
		'description' => __( 'As above. Use 0 to show every industry.', 'invergis' ),
		'input_attrs' => array( 'min' => 0, 'step' => 1 ),
	) );

	invergis_add_control( $wp_customize, 'mega_ind_cta_label', array(
		'section' => 'invergis_mega',
		'label'   => __( 'Industries menu link label', 'invergis' ),
	) );

	/* --------------------------------------------------------------------- */
	/* Mega menu promo rail                                                   */
	/* --------------------------------------------------------------------- */

	invergis_add_control( $wp_customize, 'mega_about_heading', array(
		'section'     => 'invergis_mega',
		'label'       => __( 'Who We Are: heading', 'invergis' ),
		'description' => __( 'The Who We Are panel. Its links are the children of that item in Appearance → Menus, so add, rename or reorder them there.', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'mega_about_text', array(
		'section'  => 'invergis_mega',
		'type'     => 'textarea',
		'label'    => __( 'Who We Are: supporting line', 'invergis' ),
		'sanitize' => 'sanitize_textarea_field',
	) );

	invergis_add_control( $wp_customize, 'mega_about_cta_label', array(
		'section' => 'invergis_mega',
		'label'   => __( 'Who We Are: link label', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'mega_insight', array(
		'section'     => 'invergis_mega',
		'type'        => 'select',
		'label'       => __( 'Featured insight', 'invergis' ),
		'description' => __( 'Shown in the Who We Are panel. Left on “Most recent” it follows whatever you publish next.', 'invergis' ),
		'choices'     => invergis_insight_choices(),
		'sanitize'    => 'absint',
	) );

	invergis_add_control( $wp_customize, 'mega_promo_eyebrow', array(
		'section'     => 'invergis_mega',
		'label'       => __( 'Promo eyebrow', 'invergis' ),
		'description' => __( 'The dark panel on the right of both mega menus. Clear the heading to hide the panel.', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'mega_promo_heading', array(
		'section' => 'invergis_mega',
		'label'   => __( 'Promo heading', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'mega_promo_text', array(
		'section'  => 'invergis_mega',
		'type'     => 'textarea',
		'label'    => __( 'Promo text', 'invergis' ),
		'sanitize' => 'sanitize_textarea_field',
	) );

	invergis_add_control( $wp_customize, 'mega_promo_cta_label', array(
		'section' => 'invergis_mega',
		'label'   => __( 'Promo link label', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'mega_promo_cta_url', array(
		'section' => 'invergis_mega',
		'type'    => 'url',
		'label'   => __( 'Promo link URL', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'mega_promo_image', array(
		'section'  => 'invergis_mega',
		'type'     => 'image',
		'label'    => __( 'Promo background image', 'invergis' ),
		'sanitize' => 'esc_url_raw',
	) );

	/* --------------------------------------------------------------------- */
	/* Homepage sections                                                      */
	/* --------------------------------------------------------------------- */

	$home_fields = array(
		'hero_eyebrow'      => array( 'label' => __( 'Hero eyebrow', 'invergis' )  ),
		'hero_title'        => array( 'label' => __( 'Hero headline', 'invergis' ), 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field'  ),
		'hero_text'         => array( 'label' => __( 'Hero supporting text', 'invergis' ), 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field'  ),
		'intro_heading'     => array( 'label' => __( 'Introduction heading', 'invergis' )  ),
		'intro_text'        => array( 'label' => __( 'Introduction text', 'invergis' ), 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field'  ),
		'services_heading'  => array( 'label' => __( 'Services heading', 'invergis' )  ),
		'services_overview' => array( 'label' => __( 'Services page introduction', 'invergis' ), 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field', 'description' => __( 'The Overview section on the /services/ landing page.', 'invergis' ) ),
		'industries_overview' => array( 'label' => __( 'Industries page introduction', 'invergis' ), 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field', 'description' => __( 'The Overview section on the /industries/ landing page.', 'invergis' ) ),
		'ai_heading'        => array( 'label' => __( 'AI section heading', 'invergis' )  ),
		'ai_text'           => array( 'label' => __( 'AI section text', 'invergis' ), 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field'  ),
		'ai_image'          => array( 'label' => __( 'AI section illustration', 'invergis' ), 'type' => 'image', 'sanitize' => 'esc_url_raw', 'description' => __( 'Sits between the copy and the capability grid. That section is dark, so the one the theme ships is drawn to read on navy; clear the field and the copy and grid share the row.', 'invergis' ) ),
		'why_heading'       => array( 'label' => __( 'Why-choose-us heading', 'invergis' ), 'description' => __( 'A pipe character marks where the second colour starts, e.g. "Why Organizations|Choose Us". Leave it out for a single colour.', 'invergis' ) ),
		'why_text'          => array( 'label' => __( 'Why-choose-us paragraph', 'invergis' ), 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field' ),
		'why_image'         => array( 'label' => __( 'Why-choose-us illustration', 'invergis' ), 'type' => 'image', 'description' => __( 'Sits under the paragraph. The theme ships one; replace it with your own, or clear it and the column is copy alone.', 'invergis' ) ),
		'capabilities_heading' => array( 'label' => __( 'Capabilities heading', 'invergis' )  ),
		'industries_display' => array( 'label' => __( 'Industries display word', 'invergis' ), 'description' => __( 'The large word on the left of the industries panel. Short — one or two words.', 'invergis' ) ),
		'industries_heading' => array( 'label' => __( 'Industries heading', 'invergis' ), 'description' => __( 'The bold line beside the display word.', 'invergis' ) ),
		'industries_image'   => array( 'label' => __( 'Industries illustration', 'invergis' ), 'type' => 'image', 'sanitize' => 'esc_url_raw', 'description' => __( 'Fills the right half of the industries panel and bleeds off the edge. The one the theme ships fades out towards the left so it meets the list without a seam; a replacement wants the same, or a wide image that can be cropped. Clear the field and the list has the full width.', 'invergis' ) ),
		'approach_heading'  => array( 'label' => __( 'Approach heading', 'invergis' )  ),
		'approach_image'    => array( 'label' => __( 'Approach illustration', 'invergis' ), 'type' => 'image', 'sanitize' => 'esc_url_raw', 'description' => __( 'Sits beside the heading of the timeline on the home page. The theme ships one; clear the field and the heading has the row to itself. The Our Approach page has its own setting under About Page.', 'invergis' ) ),
		'insights_heading'  => array( 'label' => __( 'Insights heading', 'invergis' )  ),
		'cta_heading'       => array( 'label' => __( 'Closing CTA heading', 'invergis' )  ),
		'cta_text'          => array( 'label' => __( 'Closing CTA text', 'invergis' ), 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field'  )
	);

	foreach ( $home_fields as $id => $field ) {
		$field['section']   = 'invergis_home';
		$field['transport'] = 'postMessage';
		invergis_add_control( $wp_customize, $id, $field );
	}

	foreach ( array(
		'hero_pillars' => __( 'Hero service links', 'invergis' ),
		'capabilities' => __( 'Technology capabilities strip', 'invergis' ),
		'intro'        => __( 'Company introduction', 'invergis' ),
		'services'     => __( 'Services grid', 'invergis' ),
		'ai'           => __( 'AI featured section', 'invergis' ),
		'why'          => __( 'Why organizations choose us', 'invergis' ),
		'digital'      => __( 'Digital capabilities', 'invergis' ),
		'industries'   => __( 'Industries', 'invergis' ),
		'approach'     => __( 'Our approach', 'invergis' ),
		'insights'     => __( 'Insights', 'invergis' ),
		'contact'      => __( 'Contact form', 'invergis' ),
	) as $id => $label ) {
		// No explicit default: an explicit one would bypass the shared map and
		// let the checkbox disagree with what the front page actually renders.
		invergis_add_control( $wp_customize, 'show_' . $id, array(
			'section' => 'invergis_home',
			'type'    => 'checkbox',
			/* translators: %s: homepage section name. */
			'label'   => sprintf( __( 'Show: %s', 'invergis' ), $label ),
		) );
	}

	/* --------------------------------------------------------------------- */
	/* About page                                                             */
	/* --------------------------------------------------------------------- */

	$about_fields = array(
		'about_heading'         => array( 'label' => __( '"About Us" heading', 'invergis' ) ),
		'about_values_heading'  => array( 'label' => __( '"Our Core Values" heading', 'invergis' ) ),
		'about_culture_heading' => array( 'label' => __( '"Work Culture" heading', 'invergis' ) ),
		'about_story_image'     => array( 'label' => __( '"About Us" illustration', 'invergis' ), 'type' => 'image', 'sanitize' => 'esc_url_raw', 'description' => __( 'Sits under the heading, beside the narrative. The theme ships one; replace it with your own, or clear it and the column is the heading alone.', 'invergis' ) ),
		'about_values_image'    => array( 'label' => __( '"Our Core Values" illustration', 'invergis' ), 'type' => 'image', 'sanitize' => 'esc_url_raw', 'description' => __( 'Sits beside the heading, above the six cards. The theme ships one; clear the field and the heading has the row to itself.', 'invergis' ) ),
		'about_approach_image'  => array( 'label' => __( '"Our Approach" illustration', 'invergis' ), 'type' => 'image', 'sanitize' => 'esc_url_raw', 'description' => __( 'Sits beside the heading on the Our Approach page. The theme ships one; clear the field and the heading has the row to itself. The compact timeline on the home page is a different section and has no illustration.', 'invergis' ) ),
		'about_culture_image'   => array( 'label' => __( '"Work Culture" illustration', 'invergis' ), 'type' => 'image', 'sanitize' => 'esc_url_raw', 'description' => __( 'Sits beside the heading on the Work Culture page. The theme ships one; clear the field and the heading has the row to itself.', 'invergis' ) ),
		'about_purpose_image'   => array( 'label' => __( '"Vision & Mission" illustration', 'invergis' ), 'type' => 'image', 'sanitize' => 'esc_url_raw', 'description' => __( 'Spans under the two panels. That section is dark, so the one the theme ships is line work on a transparent background — a replacement wants the same, or a dark image; a white one will sit on the navy as a bright block. Clear the field and the pair stands alone.', 'invergis' ) ),
	);

	foreach ( $about_fields as $id => $field ) {
		$field['section']   = 'invergis_about';
		$field['transport'] = 'postMessage';
		invergis_add_control( $wp_customize, $id, $field );
	}

	$wp_customize->get_section( 'invergis_about' )->description = __( 'Applies to any page using the About template. The narrative, vision, mission, values and culture copy live in the theme — filter invergis_default_about, invergis_default_values or invergis_default_culture to change them, or use Elementor on the page.', 'invergis' );

	/* --------------------------------------------------------------------- */
	/* Careers page                                                           */
	/* --------------------------------------------------------------------- */

	$careers_fields = array(
		'careers_why_heading' => array( 'label' => __( '"Why us" heading', 'invergis' ), 'description' => __( 'A pipe character marks where the second colour starts, e.g. "Why Engineers|Build Here". Leave it out for a single colour.', 'invergis' ) ),
		'careers_why_text'    => array( 'label' => __( '"Why us" paragraph', 'invergis' ), 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field' ),
	);

	foreach ( $careers_fields as $id => $field ) {
		$field['section']   = 'invergis_careers';
		$field['transport'] = 'postMessage';
		invergis_add_control( $wp_customize, $id, $field );
	}

	$wp_customize->get_section( 'invergis_careers' )->description = __( 'The Why Us section on the careers page speaks to candidates, not buyers, so it has its own heading and paragraph here. The six reasons beneath them live in the theme — filter invergis_default_candidate_reasons to change them. The illustration is the one set under Homepage Sections; all three pages share it.', 'invergis' );

	/* --------------------------------------------------------------------- */
	/* Contact form                                                           */
	/* --------------------------------------------------------------------- */

	invergis_add_control( $wp_customize, 'form_shortcode', array(
		'section'     => 'invergis_form',
		'label'       => __( 'Form plugin shortcode (optional)', 'invergis' ),
		'description' => __( 'Paste a Contact Form 7, WPForms or Elementor shortcode to use it instead of the built-in form, e.g. [contact-form-7 id="123"].', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'form_recipient', array(
		'section'     => 'invergis_form',
		'type'        => 'email',
		'label'       => __( 'Send inquiries to', 'invergis' ),
		'description' => __( 'Defaults to the site administration email.', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'form_success', array(
		'section'  => 'invergis_form',
		'type'     => 'textarea',
		'label'    => __( 'Success message', 'invergis' ),
		'sanitize' => 'sanitize_textarea_field',
	) );

	invergis_add_control( $wp_customize, 'recaptcha_site_key', array(
		'section'     => 'invergis_form',
		'label'       => __( 'reCAPTCHA v3 site key', 'invergis' ),
		'description' => __( 'Optional. Leave both keys blank to rely on the built-in honeypot and timing checks.', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'recaptcha_secret_key', array(
		'section' => 'invergis_form',
		'label'   => __( 'reCAPTCHA v3 secret key', 'invergis' ),
	) );

	/* --------------------------------------------------------------------- */
	/* Footer                                                                 */
	/* --------------------------------------------------------------------- */

	invergis_add_control( $wp_customize, 'footer_copyright', array(
		'section'     => 'invergis_footer',
		'label'       => __( 'Copyright line', 'invergis' ),
		'description' => __( 'Use %year% for the current year and %company% for the company name.', 'invergis' ),
	) );

	invergis_add_control( $wp_customize, 'footer_cta_heading', array(
		'section' => 'invergis_footer',
		'label'   => __( 'Footer CTA heading', 'invergis' ),
	) );

	/* --------------------------------------------------------------------- */
	/* SEO                                                                    */
	/* --------------------------------------------------------------------- */

	invergis_add_control( $wp_customize, 'seo_enabled', array(
		'section'     => 'invergis_seo',
		'type'        => 'checkbox',
		'label'       => __( 'Output theme SEO meta tags and schema', 'invergis' ),
		'description' => __( 'Automatically disabled when Yoast SEO, Rank Math or SEOPress is active.', 'invergis' ),
		'default'     => true,
	) );

	invergis_add_control( $wp_customize, 'seo_share_image', array(
		'section'  => 'invergis_seo',
		'type'     => 'image',
		'label'    => __( 'Default sharing image', 'invergis' ),
		'sanitize' => 'esc_url_raw',
	) );

	invergis_add_control( $wp_customize, 'seo_twitter', array(
		'section'     => 'invergis_seo',
		'label'       => __( 'X (Twitter) handle', 'invergis' ),
		'description' => __( 'Without the @.', 'invergis' ),
	) );

	// Live-preview bindings for the sections that support postMessage.
	$partials = array(
		'invergis_hero_title'   => array( '.hero__title', 'invergis_hero_title' ),
		'invergis_hero_text'    => array( '.hero__lead', 'invergis_hero_text' ),
		'invergis_intro_heading'=> array( '.section-intro__heading', 'invergis_intro_heading' ),
	);
	if ( isset( $wp_customize->selective_refresh ) ) {
		foreach ( $partials as $partial_id => $partial ) {
			$wp_customize->selective_refresh->add_partial(
				$partial_id,
				array(
					'selector'        => $partial[0],
					'settings'        => array( $partial[1] ),
					'render_callback' => function () use ( $partial ) {
						return esc_html( get_theme_mod( $partial[1], '' ) );
					},
				)
			);
		}
	}
}
add_action( 'customize_register', 'invergis_customize_register' );

/**
 * Live-preview script for postMessage settings.
 */
function invergis_customize_preview_js() {
	wp_enqueue_script(
		'invergis-customizer',
		INVERGIS_URI . 'assets/js/customizer.js',
		array( 'customize-preview' ),
		invergis_asset_version( 'assets/js/customizer.js' ),
		true
	);
}
add_action( 'customize_preview_init', 'invergis_customize_preview_js' );
