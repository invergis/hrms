<?php
/**
 * Comments and the comment form.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

if ( post_password_required() ) {
	return;
}
?>
<section id="comments" class="comments">
	<?php if ( have_comments() ) : ?>
		<h2 class="comments__title">
			<?php
			$invergis_count = (int) get_comments_number();
			printf(
				/* translators: %d: comment count. */
				esc_html( _n( '%d comment', '%d comments', $invergis_count, 'invergis' ) ),
				$invergis_count // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Integer.
			);
			?>
		</h2>

		<ol class="comments__list">
			<?php
			wp_list_comments(
				array(
					'style'      => 'ol',
					'short_ping' => true,
					'avatar_size'=> 44,
				)
			);
			?>
		</ol>

		<?php
		the_comments_pagination(
			array(
				'prev_text' => esc_html__( 'Older comments', 'invergis' ),
				'next_text' => esc_html__( 'Newer comments', 'invergis' ),
			)
		);
		?>
	<?php endif; ?>

	<?php if ( ! comments_open() && get_comments_number() ) : ?>
		<p class="comments__closed"><?php esc_html_e( 'Comments are closed.', 'invergis' ); ?></p>
	<?php endif; ?>

	<?php
	comment_form(
		array(
			'title_reply'        => esc_html__( 'Join the discussion', 'invergis' ),
			'class_submit'       => 'btn btn--primary',
			'comment_notes_before' => '',
		)
	);
	?>
</section>
