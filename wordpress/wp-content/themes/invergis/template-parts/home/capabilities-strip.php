<?php
/**
 * Technology capabilities strip, directly under the hero.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_capabilities = invergis_default_capabilities();
?>
<section class="capability-strip" aria-label="<?php esc_attr_e( 'Technology capabilities', 'invergis' ); ?>">
	<div class="container">
		<ul class="capability-strip__list">
			<?php foreach ( $invergis_capabilities as $invergis_capability ) : ?>
				<li class="capability-strip__item">
					<?php invergis_icon( $invergis_capability['icon'], array( 'size' => 20 ) ); ?>
					<span><?php echo esc_html( $invergis_capability['title'] ); ?></span>
				</li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
