<?php
/**
 * The site header.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;
?>
<!DOCTYPE html>
<html <?php language_attributes(); ?> class="no-js">
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<link rel="profile" href="https://gmpg.org/xfn/11">
	<?php wp_head(); ?>
</head>

<body <?php body_class(); ?>>
<?php wp_body_open(); ?>

<a class="skip-link screen-reader-text" href="#main"><?php esc_html_e( 'Skip to main content', 'invergis' ); ?></a>

<header
	id="masthead"
	class="site-header<?php echo invergis_mod( 'header_sticky', true ) ? ' site-header--sticky' : ''; ?>"
	data-header
>
	<?php
	$invergis_search = (bool) invergis_mod( 'header_search', false );
	$invergis_cta    = (bool) invergis_mod( 'header_cta', false );

	// With neither on, the actions column is empty on desktop, so the menu is
	// aligned to the right edge rather than left centred against dead space.
	$invergis_bare = ( ! $invergis_search && ! $invergis_cta ) ? ' site-header__inner--bare' : '';
	?>
	<div class="site-header__inner container<?php echo esc_attr( $invergis_bare ); ?>">
		<?php get_template_part( 'template-parts/header/branding' ); ?>

		<nav class="nav" aria-label="<?php esc_attr_e( 'Primary', 'invergis' ); ?>">
			<?php
			wp_nav_menu(
				array(
					'theme_location' => 'primary',
					'container'      => false,
					'menu_class'     => 'nav__list',
					'menu_id'        => 'invergis-primary-menu',
					'depth'          => 2,
					'walker'         => new Invergis_Nav_Walker(),
					'fallback_cb'    => 'invergis_primary_menu_fallback',
				)
			);
			?>
		</nav>

		<div class="site-header__actions">
			<?php if ( $invergis_search ) : ?>
				<button
					type="button"
					class="site-header__search-toggle"
					aria-expanded="false"
					aria-controls="site-search"
					data-search-toggle
				>
					<?php invergis_icon( 'search', array( 'size' => 20 ) ); ?>
					<span class="screen-reader-text"><?php esc_html_e( 'Search', 'invergis' ); ?></span>
				</button>
			<?php endif; ?>

			<?php
			if ( $invergis_cta ) {
				invergis_button(
					invergis_cta_label(),
					invergis_cta_url(),
					array(
						'style' => 'primary',
						'class' => 'site-header__cta',
					)
				);
			}
			?>

			<button
				type="button"
				class="site-header__burger"
				aria-expanded="false"
				aria-controls="mobile-nav"
				data-menu-toggle
			>
				<span class="site-header__burger-box" aria-hidden="true">
					<span class="site-header__burger-bar"></span>
					<span class="site-header__burger-bar"></span>
					<span class="site-header__burger-bar"></span>
				</span>
				<span class="screen-reader-text" data-menu-label><?php esc_html_e( 'Open menu', 'invergis' ); ?></span>
			</button>
		</div>
	</div>

	<?php if ( $invergis_search ) : ?>
		<div class="site-search" id="site-search" hidden>
			<div class="container">
				<?php get_search_form(); ?>
			</div>
		</div>
	<?php endif; ?>
</header>

<?php get_template_part( 'template-parts/header/nav-mobile' ); ?>

<div class="site-overlay" data-overlay hidden></div>

<main id="main" class="site-main" tabindex="-1">
