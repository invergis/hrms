<?php
/**
 * The insights sidebar.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

if ( ! is_active_sidebar( 'insights-sidebar' ) ) {
	return;
}
?>
<aside class="entry-sidebar" aria-label="<?php esc_attr_e( 'Sidebar', 'invergis' ); ?>">
	<?php dynamic_sidebar( 'insights-sidebar' ); ?>
</aside>
