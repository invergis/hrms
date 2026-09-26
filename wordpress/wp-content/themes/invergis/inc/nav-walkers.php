<?php
/**
 * Navigation walkers.
 *
 * The desktop walker adds the accessibility plumbing dropdowns need
 * (`aria-expanded`, `aria-haspopup`, `aria-controls`) and hands any item marked
 * with the `mega-menu` class over to the mega-menu renderer, so the panel is
 * driven by the service data rather than by menu items an administrator has to
 * maintain twice.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Desktop primary navigation walker.
 */
class Invergis_Nav_Walker extends Walker_Nav_Menu {

	/**
	 * Whether the item currently being rendered opens the mega menu.
	 *
	 * @var bool
	 */
	protected $in_mega = false;

	/**
	 * The children of the item currently being rendered.
	 *
	 * The Who We Are panel is built from them, and `start_el` has no other way
	 * to reach them — `display_element` is where the walker is handed the tree.
	 *
	 * @var WP_Post[]
	 */
	protected $current_children = array();

	/**
	 * Note an element's children before it is rendered.
	 *
	 * @param object $element           The element.
	 * @param array  $children_elements Children keyed by parent id, by reference.
	 * @param int    $max_depth         Maximum depth.
	 * @param int    $depth             Current depth.
	 * @param array  $args              Menu arguments.
	 * @param string $output            Menu HTML, by reference.
	 */
	public function display_element( $element, &$children_elements, $max_depth, $depth, $args, &$output ) {
		if ( $element ) {
			$this->current_children = ( 0 === $depth && ! empty( $children_elements[ $element->ID ] ) )
				? $children_elements[ $element->ID ]
				: array();
		}

		parent::display_element( $element, $children_elements, $max_depth, $depth, $args, $output );
	}

	/**
	 * Open a submenu list.
	 *
	 * @param string   $output Menu HTML, by reference.
	 * @param int      $depth  Current depth.
	 * @param stdClass $args   Menu arguments.
	 */
	public function start_lvl( &$output, $depth = 0, $args = null ) {
		if ( $this->in_mega && 0 === $depth ) {
			// The mega panel replaces the item's own submenu markup entirely.
			return;
		}

		$indent  = str_repeat( "\t", $depth );
		$output .= "\n{$indent}<ul class=\"nav__submenu\">\n";
	}

	/**
	 * Close a submenu list.
	 *
	 * @param string   $output Menu HTML, by reference.
	 * @param int      $depth  Current depth.
	 * @param stdClass $args   Menu arguments.
	 */
	public function end_lvl( &$output, $depth = 0, $args = null ) {
		if ( $this->in_mega && 0 === $depth ) {
			return;
		}

		$indent  = str_repeat( "\t", $depth );
		$output .= "{$indent}</ul>\n";
	}

	/**
	 * Render one menu item.
	 *
	 * @param string   $output Menu HTML, by reference.
	 * @param WP_Post  $item   Menu item.
	 * @param int      $depth  Current depth.
	 * @param stdClass $args   Menu arguments.
	 * @param int      $id     Menu item ID.
	 */
	public function start_el( &$output, $item, $depth = 0, $args = null, $id = 0 ) {
		// A mega item's panel is generated from its post type, so any children
		// authored under it are redundant — and must not leak into the parent
		// list once their wrapping <ul> is suppressed.
		if ( $depth > 0 && $this->in_mega ) {
			return;
		}

		$classes   = empty( $item->classes ) ? array() : (array) $item->classes;
		$has_children = in_array( 'menu-item-has-children', $classes, true );
		$mega_type = ( 0 === $depth ) ? invergis_menu_item_mega_type( $item, $classes, $has_children ) : '';
		$is_mega   = '' !== $mega_type;

		// The Who We Are panel is its children; with none to show, the item
		// falls back to an ordinary dropdown rather than opening an empty card.
		$about_panel = ( 'about' === $mega_type )
			? invergis_get_about_mega( 'invergis-mega-' . $item->ID, $this->current_children, $item->url )
			: '';

		if ( 'about' === $mega_type && '' === $about_panel ) {
			$mega_type = '';
			$is_mega   = false;
		}

		$this->in_mega = $is_mega;

		$item_classes = array( 'nav__item', 'nav__item--depth-' . $depth );
		if ( $has_children || $is_mega ) {
			$item_classes[] = 'nav__item--has-children';
		}
		if ( $is_mega ) {
			$item_classes[] = 'nav__item--mega';
			// Which panel this is, so custom CSS can reach one without
			// counting positions in the menu.
			$item_classes[] = 'nav__item--mega-' . $mega_type;
		}
		foreach ( array( 'current-menu-item', 'current-menu-ancestor', 'current-menu-parent', 'current_page_item', 'current_page_ancestor' ) as $state ) {
			if ( in_array( $state, $classes, true ) ) {
				$item_classes[] = 'is-current';
				break;
			}
		}

		$panel_id = $is_mega ? 'invergis-mega-' . $item->ID : '';

		$link_attrs = array(
			'href'   => ! empty( $item->url ) ? $item->url : '',
			'title'  => ! empty( $item->attr_title ) ? $item->attr_title : '',
			'target' => ! empty( $item->target ) ? $item->target : '',
			'rel'    => ! empty( $item->xfn ) ? $item->xfn : '',
			'class'  => 'nav__link',
		);

		if ( in_array( 'is-current', $item_classes, true ) ) {
			$link_attrs['aria-current'] = 'page';
		}

		$attributes = '';
		foreach ( $link_attrs as $name => $value ) {
			if ( '' !== $value ) {
				$attributes .= sprintf( ' %s="%s"', $name, esc_attr( $value ) );
			}
		}

		$output .= sprintf( '<li class="%s">', esc_attr( implode( ' ', $item_classes ) ) );
		$output .= sprintf(
			'<a%1$s>%2$s</a>',
			$attributes,
			esc_html( $item->title )
		);

		if ( $has_children || $is_mega ) {
			$output .= sprintf(
				'<button type="button" class="nav__toggle" aria-expanded="false"%1$s><span class="screen-reader-text">%2$s</span>%3$s</button>',
				$panel_id ? ' aria-controls="' . esc_attr( $panel_id ) . '"' : '',
				esc_html(
					sprintf(
						/* translators: %s: menu item title. */
						__( 'Show submenu for %s', 'invergis' ),
						$item->title
					)
				),
				invergis_get_icon( 'chevron-down', array( 'size' => 16, 'class' => 'nav__chevron' ) )
			);
		}

		if ( $is_mega ) {
			$output .= ( 'about' === $mega_type )
				? $about_panel
				: invergis_get_mega_menu( $panel_id, $mega_type );
		}
	}

	/**
	 * Close a menu item.
	 *
	 * @param string   $output Menu HTML, by reference.
	 * @param WP_Post  $item   Menu item.
	 * @param int      $depth  Current depth.
	 * @param stdClass $args   Menu arguments.
	 */
	public function end_el( &$output, $item, $depth = 0, $args = null ) {
		if ( $depth > 0 && $this->in_mega ) {
			return;
		}

		$output .= "</li>\n";

		if ( 0 === $depth ) {
			$this->in_mega = false;
		}
	}
}

/**
 * Which mega menu, if any, a menu item opens.
 *
 * An explicit CSS class wins; otherwise an item pointing at the services or
 * industries archive opens the matching panel, so the menus work before an
 * editor has discovered the class field.
 *
 * @param WP_Post  $item    Menu item.
 * @param string[] $classes Item CSS classes.
 * @return string 'service', 'industry', or '' for a normal item.
 */
function invergis_menu_item_mega_type( $item, $classes = array(), $has_children = false ) {
	if ( ! invergis_mod( 'mega_enabled', true ) ) {
		return '';
	}

	$classes = (array) $classes;

	if ( array_intersect( array( 'mega-menu-industries', 'invergis-mega-industries' ), $classes ) ) {
		return 'industry';
	}

	if ( array_intersect( array( 'mega-menu-about', 'invergis-mega-about' ), $classes ) ) {
		return 'about';
	}

	if ( array_intersect( array( 'mega-menu', 'invergis-mega', 'mega-menu-services' ), $classes ) ) {
		return 'service';
	}

	if ( empty( $item->url ) ) {
		return '';
	}

	$url = untrailingslashit( $item->url );

	$services = get_post_type_archive_link( 'service' );
	if ( $services && untrailingslashit( $services ) === $url ) {
		return 'service';
	}

	$industries = get_post_type_archive_link( 'industry' );
	if ( $industries && untrailingslashit( $industries ) === $url ) {
		return 'industry';
	}

	// The Who We Are panel is built from the item's own children, so an item
	// pointing at the About page only earns a panel when it has some. A bare
	// link to /about/ stays a bare link.
	if ( $has_children ) {
		$about = get_page_by_path( 'about' );

		if ( $about && untrailingslashit( (string) get_permalink( $about ) ) === $url ) {
			return 'about';
		}
	}

	return '';
}

/**
 * Whether a menu item opens a mega menu.
 *
 * @param WP_Post  $item    Menu item.
 * @param string[] $classes Item CSS classes.
 * @return bool
 */
function invergis_menu_item_is_mega( $item, $classes = array(), $has_children = false ) {
	return '' !== invergis_menu_item_mega_type( $item, $classes, $has_children );
}

/**
 * Mobile navigation walker: every parent gets a disclosure button, and the
 * submenu is a plain nested list the accordion script drives.
 */
class Invergis_Mobile_Nav_Walker extends Walker_Nav_Menu {

	/**
	 * Whether the item currently being rendered opens the services accordion.
	 *
	 * @var bool
	 */
	protected $in_mega = false;

	/**
	 * Open a submenu list.
	 *
	 * @param string   $output Menu HTML, by reference.
	 * @param int      $depth  Current depth.
	 * @param stdClass $args   Menu arguments.
	 */
	public function start_lvl( &$output, $depth = 0, $args = null ) {
		if ( $this->in_mega && 0 === $depth ) {
			// The generated service list replaces any authored submenu.
			return;
		}

		$output .= '<ul class="mobile-nav__submenu" hidden>';
	}

	/**
	 * Close a submenu list.
	 *
	 * @param string   $output Menu HTML, by reference.
	 * @param int      $depth  Current depth.
	 * @param stdClass $args   Menu arguments.
	 */
	public function end_lvl( &$output, $depth = 0, $args = null ) {
		if ( $this->in_mega && 0 === $depth ) {
			return;
		}

		$output .= '</ul>';
	}

	/**
	 * Render one menu item.
	 *
	 * @param string   $output Menu HTML, by reference.
	 * @param WP_Post  $item   Menu item.
	 * @param int      $depth  Current depth.
	 * @param stdClass $args   Menu arguments.
	 * @param int      $id     Menu item ID.
	 */
	public function start_el( &$output, $item, $depth = 0, $args = null, $id = 0 ) {
		// See the desktop walker: the generated accordion replaces any authored
		// children, which must not surface as top-level items.
		if ( $depth > 0 && $this->in_mega ) {
			return;
		}

		$classes      = empty( $item->classes ) ? array() : (array) $item->classes;
		$has_children = in_array( 'menu-item-has-children', $classes, true );
		// The drawer already renders real children as an accordion, and the Who
		// We Are panel is nothing but its children — so only the post-type
		// panels, which have no menu items behind them, are generated here.
		$mega_type    = ( 0 === $depth ) ? invergis_menu_item_mega_type( $item, $classes ) : '';
		$is_mega      = in_array( $mega_type, array( 'service', 'industry' ), true );

		$this->in_mega = $is_mega;

		$item_classes = array( 'mobile-nav__item', 'mobile-nav__item--depth-' . $depth );
		if ( $has_children || $is_mega ) {
			$item_classes[] = 'mobile-nav__item--parent';
		}

		$output .= sprintf( '<li class="%s">', esc_attr( implode( ' ', $item_classes ) ) );
		$output .= sprintf(
			'<a class="mobile-nav__link" href="%1$s">%2$s</a>',
			esc_url( $item->url ),
			esc_html( $item->title )
		);

		if ( $has_children || $is_mega ) {
			$panel_id = 'mobile-panel-' . $item->ID;
			$output  .= sprintf(
				'<button type="button" class="mobile-nav__toggle" aria-expanded="false" aria-controls="%1$s"><span class="screen-reader-text">%2$s</span>%3$s%4$s</button>',
				esc_attr( $panel_id ),
				esc_html(
					sprintf(
						/* translators: %s: menu item title. */
						__( 'Expand %s', 'invergis' ),
						$item->title
					)
				),
				invergis_get_icon( 'plus', array( 'size' => 18, 'class' => 'mobile-nav__plus' ) ),
				invergis_get_icon( 'minus', array( 'size' => 18, 'class' => 'mobile-nav__minus' ) )
			);
		}

		if ( $is_mega ) {
			$output .= invergis_get_mobile_mega( 'mobile-panel-' . $item->ID, $mega_type );
		}
	}

	/**
	 * Close a menu item.
	 *
	 * @param string   $output Menu HTML, by reference.
	 * @param WP_Post  $item   Menu item.
	 * @param int      $depth  Current depth.
	 * @param stdClass $args   Menu arguments.
	 */
	public function end_el( &$output, $item, $depth = 0, $args = null ) {
		if ( $depth > 0 && $this->in_mega ) {
			return;
		}

		$output .= '</li>';

		if ( 0 === $depth ) {
			$this->in_mega = false;
		}
	}
}

/**
 * The navigation rendered before an administrator has assigned a menu.
 *
 * Mirrors the documented information architecture and includes the mega menu,
 * so a freshly activated theme is immediately navigable. Assigning a menu to
 * the Primary location under Appearance → Menus replaces it.
 *
 * @param array $args wp_nav_menu arguments.
 */
function invergis_primary_menu_fallback( $args = array() ) {
	$items = invergis_fallback_menu_items();
	?>
	<ul class="nav__list" id="invergis-primary-menu">
		<?php foreach ( $items as $index => $item ) : ?>
			<?php
			$mega_type = ! empty( $item['mega'] ) && invergis_mod( 'mega_enabled', true ) ? $item['mega'] : '';
			$is_mega   = '' !== $mega_type;

			// The About panel is its children, so they are kept rather than
			// cleared the way a post-type panel's would be.
			$children = ( $is_mega && 'about' !== $mega_type )
				? array()
				: ( ! empty( $item['children'] ) ? $item['children'] : array() );

			$panel_id = 'invergis-mega-fallback-' . $index;

			$about_panel = ( 'about' === $mega_type )
				? invergis_get_about_mega( $panel_id, $children, $item['url'] )
				: '';

			if ( 'about' === $mega_type && '' === $about_panel ) {
				$mega_type = '';
				$is_mega   = false;
			}
			$classes  = array( 'nav__item', 'nav__item--depth-0' );

			if ( $is_mega || $children ) {
				$classes[] = 'nav__item--has-children';
			}
			if ( $is_mega ) {
				$classes[] = 'nav__item--mega';
				$classes[] = 'nav__item--mega-' . $mega_type;
			}
			?>
			<li class="<?php echo esc_attr( implode( ' ', $classes ) ); ?>">
				<a class="nav__link" href="<?php echo esc_url( $item['url'] ); ?>"><?php echo esc_html( $item['label'] ); ?></a>

				<?php if ( $is_mega || $children ) : ?>
					<button type="button" class="nav__toggle" aria-expanded="false"<?php echo $is_mega ? ' aria-controls="' . esc_attr( $panel_id ) . '"' : ''; ?>>
						<span class="screen-reader-text">
							<?php
							printf(
								/* translators: %s: menu item title. */
								esc_html__( 'Show submenu for %s', 'invergis' ),
								esc_html( $item['label'] )
							);
							?>
						</span>
						<?php invergis_icon( 'chevron-down', array( 'size' => 16, 'class' => 'nav__chevron' ) ); ?>
					</button>
				<?php endif; ?>

				<?php if ( 'about' === $mega_type ) : ?>
					<?php echo $about_panel; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped in the renderer. ?>
				<?php elseif ( $is_mega ) : ?>
					<?php echo invergis_get_mega_menu( $panel_id, $mega_type ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped in the renderer. ?>
				<?php elseif ( $children ) : ?>
					<ul class="nav__submenu">
						<?php foreach ( $children as $child ) : ?>
							<li class="nav__item nav__item--depth-1">
								<a class="nav__link" href="<?php echo esc_url( $child['url'] ); ?>"><?php echo esc_html( $child['label'] ); ?></a>
							</li>
						<?php endforeach; ?>
					</ul>
				<?php endif; ?>
			</li>
		<?php endforeach; ?>
	</ul>
	<?php
}

/**
 * The mobile counterpart of the fallback navigation.
 */
function invergis_mobile_menu_fallback() {
	$items = invergis_fallback_menu_items();
	?>
	<ul class="mobile-nav__list">
		<?php foreach ( $items as $index => $item ) : ?>
			<?php
			// Only the post-type panels are generated for the drawer; the
			// About group already has real children to list as an accordion.
			$mega_type = ! empty( $item['mega'] ) && invergis_mod( 'mega_enabled', true ) ? $item['mega'] : '';
			$is_mega   = in_array( $mega_type, array( 'service', 'industry' ), true );
			$children  = $is_mega ? array() : ( ! empty( $item['children'] ) ? $item['children'] : array() );
			$panel_id  = 'mobile-fallback-' . $index;
			?>
			<li class="mobile-nav__item mobile-nav__item--depth-0<?php echo ( $is_mega || $children ) ? ' mobile-nav__item--parent' : ''; ?>">
				<a class="mobile-nav__link" href="<?php echo esc_url( $item['url'] ); ?>"><?php echo esc_html( $item['label'] ); ?></a>

				<?php if ( $is_mega || $children ) : ?>
					<button type="button" class="mobile-nav__toggle" aria-expanded="false" aria-controls="<?php echo esc_attr( $panel_id ); ?>">
						<span class="screen-reader-text">
							<?php
							printf(
								/* translators: %s: menu item title. */
								esc_html__( 'Expand %s', 'invergis' ),
								esc_html( $item['label'] )
							);
							?>
						</span>
						<?php invergis_icon( 'plus', array( 'size' => 18, 'class' => 'mobile-nav__plus' ) ); ?>
						<?php invergis_icon( 'minus', array( 'size' => 18, 'class' => 'mobile-nav__minus' ) ); ?>
					</button>
				<?php endif; ?>

				<?php if ( $is_mega ) : ?>
					<?php echo invergis_get_mobile_mega( $panel_id, $mega_type ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped in the renderer. ?>
				<?php elseif ( $children ) : ?>
					<ul class="mobile-nav__submenu" id="<?php echo esc_attr( $panel_id ); ?>" hidden>
						<?php foreach ( $children as $child ) : ?>
							<li class="mobile-nav__item mobile-nav__item--depth-1">
								<a class="mobile-nav__link" href="<?php echo esc_url( $child['url'] ); ?>"><?php echo esc_html( $child['label'] ); ?></a>
							</li>
						<?php endforeach; ?>
					</ul>
				<?php endif; ?>
			</li>
		<?php endforeach; ?>
	</ul>
	<?php
}

/**
 * The default information architecture used by both fallback menus.
 *
 * @return array<int,array<string,mixed>>
 */
function invergis_fallback_menu_items() {
	$about   = get_page_by_path( 'about' );
	$careers = get_post_type_archive_link( 'job' );

	$items = array(
		array(
			'label' => __( 'Home', 'invergis' ),
			'url'   => home_url( '/' ),
		),
		array(
			'label'    => __( 'Who We Are', 'invergis' ),
			'url'      => $about ? get_permalink( $about ) : home_url( '/about/' ),
			'mega'     => 'about',
			'children' => array_values(
				array_filter(
					array(
						array(
							'label' => __( 'About Us', 'invergis' ),
							'url'   => $about ? get_permalink( $about ) : home_url( '/about/' ),
						),
						array(
							'label' => __( 'Our Approach', 'invergis' ),
							'url'   => invergis_about_subpage_url( 'our-approach' ),
						),
						array(
							'label' => __( 'Work Culture', 'invergis' ),
							'url'   => invergis_about_subpage_url( 'work-culture' ),
						),
						array(
							'label' => __( 'Careers', 'invergis' ),
							'url'   => $careers ? $careers : home_url( '/careers/' ),
						),
					),
					// A page that has not been created yet gets no dead link.
					static function ( $child ) {
						return ! empty( $child['url'] );
					}
				)
			),
		),
		array(
			'label' => __( 'What We Do', 'invergis' ),
			'url'   => invergis_services_url(),
			'mega'  => 'service',
		),
		array(
			'label' => __( 'Industries', 'invergis' ),
			'url'   => get_post_type_archive_link( 'industry' ) ? get_post_type_archive_link( 'industry' ) : home_url( '/industries/' ),
			'mega'  => 'industry',
		),
		array(
			'label' => __( 'Insights', 'invergis' ),
			'url'   => get_post_type_archive_link( 'insight' ) ? get_post_type_archive_link( 'insight' ) : home_url( '/insights/' ),
		),
		array(
			'label' => __( 'Contact Us', 'invergis' ),
			'url'   => invergis_cta_url(),
		),
	);

	/**
	 * Filter the fallback navigation structure.
	 *
	 * @param array $items Menu item definitions.
	 */
	return apply_filters( 'invergis_fallback_menu_items', $items );
}
