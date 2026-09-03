<?php
/**
 * The search form.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_search_id = 'search-field-' . wp_unique_id();
?>
<form role="search" method="get" class="search-form" action="<?php echo esc_url( home_url( '/' ) ); ?>">
	<label class="screen-reader-text" for="<?php echo esc_attr( $invergis_search_id ); ?>">
		<?php esc_html_e( 'Search this site', 'invergis' ); ?>
	</label>

	<div class="search-form__field">
		<?php invergis_icon( 'search', array( 'size' => 20, 'class' => 'search-form__icon' ) ); ?>
		<input
			type="search"
			id="<?php echo esc_attr( $invergis_search_id ); ?>"
			class="search-form__input"
			placeholder="<?php esc_attr_e( 'Search services, industries and insights…', 'invergis' ); ?>"
			value="<?php echo esc_attr( get_search_query() ); ?>"
			name="s"
		>
		<button type="submit" class="search-form__submit">
			<?php esc_html_e( 'Search', 'invergis' ); ?>
		</button>
	</div>
</form>
