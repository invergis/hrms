<?php
/**
 * One footer link column.
 *
 * Renders an assigned menu when the location has one, and a generated list of
 * services, industries or resources otherwise.
 *
 * @package Invergis
 *
 * @var array $args title, location, fallback.
 */

defined( 'ABSPATH' ) || exit;

$invergis_title    = isset( $args['title'] ) ? $args['title'] : '';
$invergis_location = isset( $args['location'] ) ? $args['location'] : '';
$invergis_fallback = isset( $args['fallback'] ) ? array_filter( (array) $args['fallback'] ) : array();
?>
<div class="footer-column">
	<h2 class="footer-column__title"><?php echo esc_html( $invergis_title ); ?></h2>

	<?php if ( $invergis_location && has_nav_menu( $invergis_location ) ) : ?>
		<?php
		wp_nav_menu(
			array(
				'theme_location' => $invergis_location,
				'container'      => false,
				'menu_class'     => 'footer-column__list',
				'depth'          => 1,
			)
		);
		?>
	<?php else : ?>
		<ul class="footer-column__list">
			<?php foreach ( $invergis_fallback as $invergis_link ) : ?>
				<?php if ( empty( $invergis_link['url'] ) ) { continue; } ?>
				<li>
					<a href="<?php echo esc_url( $invergis_link['url'] ); ?>"><?php echo esc_html( $invergis_link['label'] ); ?></a>
				</li>
			<?php endforeach; ?>
		</ul>
	<?php endif; ?>
</div>
