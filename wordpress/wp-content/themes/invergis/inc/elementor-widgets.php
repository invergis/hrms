<?php
/**
 * Elementor widgets.
 *
 * Each widget renders the same template part the PHP templates use, so a page
 * assembled in Elementor and one rendered by the theme are the same markup and
 * the same CSS. Elementor re-instantiates widget classes from the stored
 * element data, so each widget is its own small class rather than one generic
 * class configured at registration time.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

if ( ! did_action( 'elementor/loaded' ) ) {
	return;
}

/**
 * Shared behaviour for the theme's Elementor widgets.
 */
abstract class Invergis_Elementor_Widget_Base extends \Elementor\Widget_Base {

	/**
	 * Widget categories.
	 *
	 * @return string[]
	 */
	public function get_categories() {
		return array( 'invergis' );
	}

	/**
	 * Keywords for the widget search.
	 *
	 * @return string[]
	 */
	public function get_keywords() {
		return array( 'invergis', 'enterprise', 'technology' );
	}

	/**
	 * The theme stylesheets the widget depends on.
	 *
	 * @return string[]
	 */
	public function get_style_depends() {
		return array( 'invergis-main', 'invergis-sections' );
	}

	/**
	 * Add the heading, eyebrow and description controls most sections share.
	 *
	 * @param array $defaults eyebrow, heading, text.
	 */
	protected function add_header_controls( $defaults = array() ) {
		$defaults = wp_parse_args( $defaults, array( 'eyebrow' => '', 'heading' => '', 'text' => '' ) );

		$this->add_control(
			'eyebrow',
			array(
				'label'   => __( 'Eyebrow', 'invergis' ),
				'type'    => \Elementor\Controls_Manager::TEXT,
				'default' => $defaults['eyebrow'],
			)
		);

		$this->add_control(
			'heading',
			array(
				'label'   => __( 'Heading', 'invergis' ),
				'type'    => \Elementor\Controls_Manager::TEXT,
				'default' => $defaults['heading'],
			)
		);

		$this->add_control(
			'text',
			array(
				'label'   => __( 'Supporting text', 'invergis' ),
				'type'    => \Elementor\Controls_Manager::TEXTAREA,
				'rows'    => 3,
				'default' => $defaults['text'],
			)
		);
	}
}

/**
 * Hero section.
 */
class Invergis_Widget_Hero extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-hero';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Enterprise Hero', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-banner';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );
		$this->add_control( 'note', array(
			'type' => \Elementor\Controls_Manager::RAW_HTML,
			'raw'  => esc_html__( 'Hero copy is managed in Customizer → Invergis Theme → Homepage Sections so it stays consistent wherever the hero is used.', 'invergis' ),
			'content_classes' => 'elementor-descriptor',
		) );
		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		get_template_part( 'template-parts/home/hero' );
	}
}

/**
 * Service cards grid.
 */
class Invergis_Widget_Services extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-services';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Service Cards', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-gallery-grid';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );

		$this->add_header_controls(
			array(
				'eyebrow' => __( 'What We Do', 'invergis' ),
				'heading' => __( 'End-to-End Technology Solutions', 'invergis' ),
			)
		);

		$this->add_control(
			'limit',
			array(
				'label'   => __( 'Number of services', 'invergis' ),
				'type'    => \Elementor\Controls_Manager::NUMBER,
				'min'     => 1,
				'max'     => 20,
				'default' => 10,
			)
		);

		$this->add_control(
			'show_link',
			array(
				'label'        => __( 'Show "Explore Our Services" link', 'invergis' ),
				'type'         => \Elementor\Controls_Manager::SWITCHER,
				'default'      => 'yes',
				'return_value' => 'yes',
			)
		);

		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		$settings = $this->get_settings_for_display();
		$limit    = max( 1, (int) $settings['limit'] );

		echo '<div class="section section--services">';
		echo '<div class="section__grid" aria-hidden="true"></div>';
		echo '<div class="container">';

		invergis_section_header(
			array(
				'eyebrow'    => $settings['eyebrow'],
				'heading'    => $settings['heading'],
				'text'       => $settings['text'],
				'link_label' => 'yes' === $settings['show_link'] ? __( 'Explore Our Services', 'invergis' ) : '',
				'link_url'   => invergis_services_url(),
				'invert'     => true,
			)
		);

		echo '<div class="card-grid card-grid--services">';
		foreach ( invergis_get_services( $limit ) as $index => $service ) {
			get_template_part( 'template-parts/cards/service', null, array( 'service' => $service, 'index' => $index ) );
		}
		echo '</div></div></div>';
	}
}

/**
 * Industry cards grid.
 */
class Invergis_Widget_Industries extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-industries';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Industry Cards', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-nested-carousel';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );

		$this->add_header_controls(
			array(
				'eyebrow' => __( 'Industries', 'invergis' ),
				'heading' => __( 'Technology Solutions Built for Your Industry', 'invergis' ),
			)
		);

		$this->add_control(
			'limit',
			array(
				'label'   => __( 'Number of industries', 'invergis' ),
				'type'    => \Elementor\Controls_Manager::NUMBER,
				'min'     => 1,
				'max'     => 20,
				'default' => 8,
			)
		);

		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		$settings = $this->get_settings_for_display();

		echo '<div class="section section--industries">';
		echo '<div class="section__grid" aria-hidden="true"></div>';
		echo '<div class="container">';

		invergis_section_header(
			array(
				'eyebrow' => $settings['eyebrow'],
				'heading' => $settings['heading'],
				'text'    => $settings['text'],
				'invert'  => true,
			)
		);

		echo '<div class="card-grid card-grid--industries">';
		foreach ( invergis_get_industries( max( 1, (int) $settings['limit'] ) ) as $index => $industry ) {
			get_template_part( 'template-parts/cards/industry', null, array( 'industry' => $industry, 'index' => $index ) );
		}
		echo '</div></div></div>';
	}
}

/**
 * Insight cards.
 */
class Invergis_Widget_Insights extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-insights';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Insight Cards', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-posts-grid';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );

		$this->add_header_controls(
			array(
				'eyebrow' => __( 'Insights', 'invergis' ),
				'heading' => __( 'Insights & Perspectives', 'invergis' ),
			)
		);

		$terms   = get_terms( array( 'taxonomy' => 'insight_category', 'hide_empty' => false ) );
		$choices = array( '' => __( 'All categories', 'invergis' ) );

		if ( ! is_wp_error( $terms ) ) {
			foreach ( $terms as $term ) {
				$choices[ $term->slug ] = $term->name;
			}
		}

		$this->add_control(
			'category',
			array(
				'label'   => __( 'Category', 'invergis' ),
				'type'    => \Elementor\Controls_Manager::SELECT,
				'options' => $choices,
				'default' => '',
			)
		);

		$this->add_control(
			'limit',
			array(
				'label'   => __( 'Number of insights', 'invergis' ),
				'type'    => \Elementor\Controls_Manager::NUMBER,
				'min'     => 1,
				'max'     => 12,
				'default' => 3,
			)
		);

		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		$settings = $this->get_settings_for_display();

		$query_args = array(
			'post_type'      => 'insight',
			'post_status'    => 'publish',
			'posts_per_page' => max( 1, (int) $settings['limit'] ),
			'no_found_rows'  => true,
		);

		if ( $settings['category'] ) {
			$query_args['tax_query'] = array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
				array(
					'taxonomy' => 'insight_category',
					'field'    => 'slug',
					'terms'    => sanitize_title( $settings['category'] ),
				),
			);
		}

		$query = new WP_Query( $query_args );

		if ( ! $query->have_posts() ) {
			return;
		}

		echo '<div class="section section--insights"><div class="container">';

		invergis_section_header(
			array(
				'eyebrow'    => $settings['eyebrow'],
				'heading'    => $settings['heading'],
				'text'       => $settings['text'],
				'link_label' => __( 'All insights', 'invergis' ),
				'link_url'   => (string) get_post_type_archive_link( 'insight' ),
			)
		);

		echo '<div class="card-grid card-grid--insights">';
		while ( $query->have_posts() ) {
			$query->the_post();
			get_template_part( 'template-parts/cards/insight' );
		}
		wp_reset_postdata();
		echo '</div></div></div>';
	}
}

/**
 * Open positions list.
 */
class Invergis_Widget_Jobs extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-jobs';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Job Cards', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-post-list';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );

		$this->add_header_controls(
			array(
				'eyebrow' => __( 'Open Positions', 'invergis' ),
				'heading' => __( 'Roles we are hiring for', 'invergis' ),
			)
		);

		$this->add_control(
			'limit',
			array(
				'label'   => __( 'Number of roles', 'invergis' ),
				'type'    => \Elementor\Controls_Manager::NUMBER,
				'min'     => 1,
				'max'     => 50,
				'default' => 10,
			)
		);

		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		$settings = $this->get_settings_for_display();

		$query = new WP_Query(
			array(
				'post_type'      => 'job',
				'post_status'    => 'publish',
				'posts_per_page' => max( 1, (int) $settings['limit'] ),
				'no_found_rows'  => true,
			)
		);

		echo '<div class="section"><div class="container">';

		invergis_section_header(
			array(
				'eyebrow' => $settings['eyebrow'],
				'heading' => $settings['heading'],
				'text'    => $settings['text'],
			)
		);

		if ( $query->have_posts() ) {
			echo '<div class="job-list">';
			while ( $query->have_posts() ) {
				$query->the_post();
				get_template_part( 'template-parts/cards/job' );
			}
			wp_reset_postdata();
			echo '</div>';
		} else {
			echo '<p class="empty-state">' . esc_html__( 'There are no open positions listed right now.', 'invergis' ) . '</p>';
		}

		echo '</div></div>';
	}
}

/**
 * Closing CTA band.
 */
class Invergis_Widget_Cta extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-cta';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'CTA Band', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-call-to-action';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );

		$this->add_control(
			'heading',
			array(
				'label'   => __( 'Heading', 'invergis' ),
				'type'    => \Elementor\Controls_Manager::TEXT,
				'default' => __( 'Ready to Move Your Technology Forward?', 'invergis' ),
			)
		);

		$this->add_control(
			'text',
			array(
				'label' => __( 'Supporting text', 'invergis' ),
				'type'  => \Elementor\Controls_Manager::TEXTAREA,
				'rows'  => 3,
			)
		);

		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		$settings = $this->get_settings_for_display();

		get_template_part(
			'template-parts/home/cta',
			null,
			array(
				'heading' => $settings['heading'],
				'text'    => $settings['text'],
			)
		);
	}
}

/**
 * Approach timeline.
 */
class Invergis_Widget_Approach extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-approach';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Approach Timeline', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-time-line';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );
		$this->add_control( 'note', array(
			'type' => \Elementor\Controls_Manager::RAW_HTML,
			'raw'  => esc_html__( 'Renders the five-stage delivery approach used across the site.', 'invergis' ),
			'content_classes' => 'elementor-descriptor',
		) );
		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		get_template_part( 'template-parts/service/approach' );
	}
}

/**
 * Our Approach — the same five phases, opened up.
 *
 * Separate from the timeline widget rather than an option on it, because the
 * two answer different questions and a page wants one or the other, not a
 * toggle between them.
 */
class Invergis_Widget_Approach_Detail extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-approach-detail';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Our Approach (detailed)', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-bullet-list';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );
		$this->add_control( 'note', array(
			'type' => \Elementor\Controls_Manager::RAW_HTML,
			'raw'  => esc_html__( 'The five delivery phases in full: what happens in each and what the client is left with. The same phases as the Approach Timeline, so editing one updates both.', 'invergis' ),
			'content_classes' => 'elementor-descriptor',
		) );
		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		get_template_part( 'template-parts/about/approach' );
	}
}

/**
 * Inquiry form.
 */
class Invergis_Widget_Form extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-form';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Inquiry Form', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-form-horizontal';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );

		$this->add_control(
			'heading',
			array(
				'label'   => __( 'Heading', 'invergis' ),
				'type'    => \Elementor\Controls_Manager::TEXT,
				'default' => __( 'Tell us about your initiative', 'invergis' ),
			)
		);

		$this->add_control(
			'text',
			array(
				'label' => __( 'Supporting text', 'invergis' ),
				'type'  => \Elementor\Controls_Manager::TEXTAREA,
				'rows'  => 3,
			)
		);

		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		$settings = $this->get_settings_for_display();

		invergis_contact_form(
			array(
				'heading' => $settings['heading'],
				'text'    => $settings['text'],
			)
		);
	}
}


/**
 * Capabilities Strip.
 */
class Invergis_Widget_Capabilities_Strip extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-capabilities-strip';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Capabilities Strip', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-menu-bar';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );
		$this->add_control( 'note', array(
			'type'            => \Elementor\Controls_Manager::RAW_HTML,
			'raw'             => esc_html__( 'The short capability strip that sits under the hero. Its labels come from Customize - Invergis Theme.', 'invergis' ),
			'content_classes' => 'elementor-descriptor',
		) );
		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		get_template_part( 'template-parts/home/capabilities-strip' );
	}
}

/**
 * Intro Statement.
 */
class Invergis_Widget_Intro extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-intro';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Intro Statement', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-text';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );
		$this->add_control( 'note', array(
			'type'            => \Elementor\Controls_Manager::RAW_HTML,
			'raw'             => esc_html__( 'The positioning statement and its figures. Edit the copy in Customize - Invergis Theme.', 'invergis' ),
			'content_classes' => 'elementor-descriptor',
		) );
		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		get_template_part( 'template-parts/home/intro' );
	}
}

/**
 * AI Section.
 */
class Invergis_Widget_Ai extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-ai';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'AI Section', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-cog';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );
		$this->add_control( 'note', array(
			'type'            => \Elementor\Controls_Manager::RAW_HTML,
			'raw'             => esc_html__( 'The artificial-intelligence band and its list of applications.', 'invergis' ),
			'content_classes' => 'elementor-descriptor',
		) );
		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		get_template_part( 'template-parts/home/ai' );
	}
}

/**
 * Why Invergis.
 */
class Invergis_Widget_Why extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-why';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Why Invergis', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-favorite';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );
		$this->add_control( 'note', array(
			'type'            => \Elementor\Controls_Manager::RAW_HTML,
			'raw'             => esc_html__( 'The differentiator cards - expertise, partnership, delivery and the rest.', 'invergis' ),
			'content_classes' => 'elementor-descriptor',
		) );
		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		get_template_part( 'template-parts/home/why' );
	}
}

/**
 * Digital Capabilities.
 */
class Invergis_Widget_Digital extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-digital';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Digital Capabilities', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-gallery-grid';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );
		$this->add_control( 'note', array(
			'type'            => \Elementor\Controls_Manager::RAW_HTML,
			'raw'             => esc_html__( 'The digital capability cards.', 'invergis' ),
			'content_classes' => 'elementor-descriptor',
		) );
		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		get_template_part( 'template-parts/home/capabilities' );
	}
}

/**
 * Contact Block.
 */
class Invergis_Widget_Contact extends Invergis_Elementor_Widget_Base {

	/** @return string Widget name. */
	public function get_name() {
		return 'invergis-contact';
	}

	/** @return string Widget title. */
	public function get_title() {
		return __( 'Contact Block', 'invergis' );
	}

	/** @return string Widget icon. */
	public function get_icon() {
		return 'eicon-envelope';
	}

	/**
	 * Controls.
	 */
	protected function register_controls() {
		$this->start_controls_section( 'content', array( 'label' => __( 'Content', 'invergis' ) ) );
		$this->add_control( 'note', array(
			'type'            => \Elementor\Controls_Manager::RAW_HTML,
			'raw'             => esc_html__( 'The contact details beside the inquiry form, as the homepage shows them.', 'invergis' ),
			'content_classes' => 'elementor-descriptor',
		) );
		$this->end_controls_section();
	}

	/**
	 * Render.
	 */
	protected function render() {
		get_template_part( 'template-parts/home/contact' );
	}
}

/**
 * The widget classes this theme registers.
 *
 * @return string[]
 */
function invergis_elementor_widget_classes() {
	return array(
		'Invergis_Widget_Hero',
		'Invergis_Widget_Capabilities_Strip',
		'Invergis_Widget_Intro',
		'Invergis_Widget_Services',
		'Invergis_Widget_Ai',
		'Invergis_Widget_Why',
		'Invergis_Widget_Digital',
		'Invergis_Widget_Industries',
		'Invergis_Widget_Insights',
		'Invergis_Widget_Jobs',
		'Invergis_Widget_Approach',
		'Invergis_Widget_Approach_Detail',
		'Invergis_Widget_Cta',
		'Invergis_Widget_Contact',
		'Invergis_Widget_Form',
	);
}
