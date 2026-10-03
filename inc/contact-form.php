<?php
/**
 * Inquiry form: rendering, validation, storage and notification.
 *
 * Submissions post to admin-post.php (no AJAX, so the form degrades to working
 * HTML), are checked against a nonce, a honeypot, a submission-time floor, a
 * per-IP rate limit and optionally reCAPTCHA v3, then stored as a private
 * `inquiry` record before the notification email is sent — a mail failure never
 * loses the lead.
 *
 * An administrator can bypass all of this by pasting a Contact Form 7, WPForms
 * or Elementor shortcode into Customizer → Invergis Theme → Contact Form.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Free-mail domains the client-side script flags as non-business addresses.
 *
 * @return string[]
 */
function invergis_blocked_email_domains() {
	/**
	 * Filter the free-mail domain list used for the soft business-email hint.
	 *
	 * @param string[] $domains Domain names.
	 */
	return apply_filters(
		'invergis_free_email_domains',
		array( 'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com', 'aol.com', 'icloud.com', 'proton.me', 'protonmail.com', 'mail.com', 'gmx.com', 'yandex.com' )
	);
}

/**
 * Register the private inquiry record type.
 */
function invergis_register_inquiry_type() {
	register_post_type(
		'inquiry',
		array(
			'labels'          => invergis_cpt_labels( __( 'Inquiry', 'invergis' ), __( 'Inquiries', 'invergis' ) ),
			'public'          => false,
			'show_ui'         => true,
			'show_in_menu'    => true,
			'show_in_rest'    => false,
			'menu_icon'       => 'dashicons-email-alt',
			'menu_position'   => 27,
			'capability_type' => 'post',
			'capabilities'    => array( 'create_posts' => 'do_not_allow' ),
			'map_meta_cap'    => true,
			'supports'        => array( 'title' ),
			'has_archive'     => false,
			'rewrite'         => false,
			'exclude_from_search' => true,
		)
	);
}
add_action( 'init', 'invergis_register_inquiry_type' );

/**
 * The fields the form collects, in render order.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_form_fields() {
	$services   = array();
	foreach ( invergis_get_services() as $service ) {
		$services[ $service['slug'] ] = $service['title'];
	}
	$services['other'] = __( 'Something else', 'invergis' );

	$industries = array();
	foreach ( invergis_get_industries() as $industry ) {
		$industries[ $industry['slug'] ] = $industry['title'];
	}
	$industries['other'] = __( 'Other', 'invergis' );

	return array(
		'first_name' => array( 'label' => __( 'First Name', 'invergis' ), 'type' => 'text', 'required' => true, 'autocomplete' => 'given-name', 'width' => 'half' ),
		'last_name'  => array( 'label' => __( 'Last Name', 'invergis' ), 'type' => 'text', 'required' => true, 'autocomplete' => 'family-name', 'width' => 'half' ),
		'company'    => array( 'label' => __( 'Company', 'invergis' ), 'type' => 'text', 'required' => true, 'autocomplete' => 'organization', 'width' => 'half' ),
		'email'      => array( 'label' => __( 'Business Email', 'invergis' ), 'type' => 'email', 'required' => true, 'autocomplete' => 'email', 'width' => 'half' ),
		'phone'      => array( 'label' => __( 'Phone', 'invergis' ), 'type' => 'tel', 'required' => false, 'autocomplete' => 'tel', 'width' => 'half' ),
		'industry'   => array( 'label' => __( 'Industry', 'invergis' ), 'type' => 'select', 'required' => false, 'choices' => $industries, 'width' => 'half' ),
		'service'    => array( 'label' => __( 'Service Interested In', 'invergis' ), 'type' => 'select', 'required' => false, 'choices' => $services, 'width' => 'full' ),
		'message'    => array( 'label' => __( 'Message', 'invergis' ), 'type' => 'textarea', 'required' => true, 'width' => 'full' ),
	);
}

/**
 * Render the inquiry form.
 *
 * @param array $args heading, text, compact (bool).
 */
function invergis_contact_form( $args = array() ) {
	$args = wp_parse_args(
		$args,
		array(
			'heading' => '',
			'text'    => '',
			'compact' => false,
		)
	);

	/**
	 * Fires as a form is about to be rendered on the front end.
	 *
	 * The page carries a security token from here on, so it must not be served
	 * from a page cache. The theme's own listener tells the caches it knows
	 * about; a site on another cache can hook the same action.
	 */
	do_action( 'invergis_inquiry_form_rendered' );

	$shortcode = invergis_mod( 'form_shortcode', '' );
	if ( $shortcode ) {
		echo do_shortcode( wp_kses_post( $shortcode ) );
		return;
	}

	$state  = invergis_form_state();
	$fields = invergis_form_fields();
	$action = esc_url( admin_url( 'admin-post.php' ) );
	?>
	<div class="inquiry<?php echo $args['compact'] ? ' inquiry--compact' : ''; ?>" id="inquiry">
		<?php if ( $args['heading'] ) : ?>
			<h2 class="inquiry__heading"><?php echo esc_html( $args['heading'] ); ?></h2>
		<?php endif; ?>

		<?php if ( $args['text'] ) : ?>
			<p class="inquiry__text"><?php echo esc_html( $args['text'] ); ?></p>
		<?php endif; ?>

		<?php if ( 'sent' === $state['status'] ) : ?>
			<div class="alert alert--success" role="status" tabindex="-1" id="inquiry-status">
				<?php invergis_icon( 'check', array( 'size' => 20 ) ); ?>
				<p><?php echo esc_html( invergis_mod( 'form_success', __( 'Thank you — your inquiry has reached our team. A consultant will respond within one business day.', 'invergis' ) ) ); ?></p>
			</div>
		<?php elseif ( $state['errors'] ) : ?>
			<div class="alert alert--error" role="alert" tabindex="-1" id="inquiry-status">
				<p><strong><?php esc_html_e( 'Your inquiry was not sent.', 'invergis' ); ?></strong></p>
				<ul>
					<?php foreach ( $state['errors'] as $error ) : ?>
						<li><?php echo esc_html( $error ); ?></li>
					<?php endforeach; ?>
				</ul>
			</div>
		<?php endif; ?>

		<form class="inquiry__form" method="post" action="<?php echo $action; ?>" novalidate>
			<input type="hidden" name="action" value="invergis_inquiry">
			<input type="hidden" name="invergis_redirect" value="<?php echo esc_url( invergis_current_url() ); ?>">
			<input type="hidden" name="invergis_started" value="<?php echo esc_attr( time() ); ?>">
			<input type="hidden" name="invergis_recaptcha_token" value="">
			<?php wp_nonce_field( 'invergis_inquiry', 'invergis_inquiry_nonce' ); ?>

			<?php // Honeypot: hidden from users, irresistible to bots. ?>
			<div class="inquiry__trap" aria-hidden="true">
				<label for="invergis-website"><?php esc_html_e( 'Leave this field empty', 'invergis' ); ?></label>
				<input type="text" id="invergis-website" name="invergis_website" tabindex="-1" autocomplete="off" value="">
			</div>

			<div class="inquiry__grid">
				<?php foreach ( $fields as $name => $field ) : ?>
					<?php
					$field_id  = 'inquiry-' . $name;
					$value     = isset( $state['values'][ $name ] ) ? $state['values'][ $name ] : '';
					$has_error = in_array( $name, $state['error_fields'], true );
					$describe  = $has_error ? ' aria-describedby="' . esc_attr( $field_id . '-error' ) . '" aria-invalid="true"' : '';
					?>
					<p class="inquiry__field inquiry__field--<?php echo esc_attr( $field['width'] ); ?><?php echo $has_error ? ' has-error' : ''; ?>">
						<label for="<?php echo esc_attr( $field_id ); ?>">
							<?php echo esc_html( $field['label'] ); ?>
							<?php if ( $field['required'] ) : ?>
								<span class="required" aria-hidden="true">*</span>
								<span class="screen-reader-text"><?php esc_html_e( '(required)', 'invergis' ); ?></span>
							<?php endif; ?>
						</label>

						<?php if ( 'textarea' === $field['type'] ) : ?>
							<textarea id="<?php echo esc_attr( $field_id ); ?>" name="<?php echo esc_attr( $name ); ?>" rows="5" <?php echo $field['required'] ? 'required' : ''; ?><?php echo $describe; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above. ?>><?php echo esc_textarea( $value ); ?></textarea>
						<?php elseif ( 'select' === $field['type'] ) : ?>
							<select id="<?php echo esc_attr( $field_id ); ?>" name="<?php echo esc_attr( $name ); ?>" <?php echo $field['required'] ? 'required' : ''; ?><?php echo $describe; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above. ?>>
								<option value=""><?php esc_html_e( '— Select —', 'invergis' ); ?></option>
								<?php foreach ( $field['choices'] as $choice_value => $choice_label ) : ?>
									<option value="<?php echo esc_attr( $choice_value ); ?>" <?php selected( $choice_value, $value ); ?>><?php echo esc_html( $choice_label ); ?></option>
								<?php endforeach; ?>
							</select>
						<?php else : ?>
							<input
								type="<?php echo esc_attr( $field['type'] ); ?>"
								id="<?php echo esc_attr( $field_id ); ?>"
								name="<?php echo esc_attr( $name ); ?>"
								value="<?php echo esc_attr( $value ); ?>"
								autocomplete="<?php echo esc_attr( isset( $field['autocomplete'] ) ? $field['autocomplete'] : 'off' ); ?>"
								<?php echo $field['required'] ? 'required' : ''; ?>
								<?php echo $describe; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above. ?>
							>
						<?php endif; ?>

						<?php if ( $has_error ) : ?>
							<span class="inquiry__error" id="<?php echo esc_attr( $field_id . '-error' ); ?>"><?php esc_html_e( 'Please check this field.', 'invergis' ); ?></span>
						<?php endif; ?>
					</p>
				<?php endforeach; ?>
			</div>

			<div class="inquiry__actions">
				<button type="submit" class="btn btn--primary">
					<?php esc_html_e( 'Submit Inquiry', 'invergis' ); ?>
					<?php invergis_icon( 'arrow-right', array( 'size' => 18, 'class' => 'btn__icon' ) ); ?>
				</button>
				<p class="inquiry__privacy">
					<?php esc_html_e( 'We use your details only to respond to this inquiry.', 'invergis' ); ?>
					<?php
					$privacy = get_privacy_policy_url();
					if ( $privacy ) :
						?>
						<a href="<?php echo esc_url( $privacy ); ?>"><?php esc_html_e( 'Privacy Policy', 'invergis' ); ?></a>
					<?php endif; ?>
				</p>
			</div>
		</form>
	</div>
	<?php
}

/**
 * Shortcode wrapper for the inquiry form.
 *
 * @param array $atts Shortcode attributes.
 * @return string
 */
function invergis_contact_form_shortcode( $atts ) {
	$atts = shortcode_atts(
		array(
			'heading' => '',
			'text'    => '',
			'compact' => '',
		),
		$atts,
		'invergis_contact_form'
	);

	ob_start();
	invergis_contact_form(
		array(
			'heading' => $atts['heading'],
			'text'    => $atts['text'],
			'compact' => (bool) $atts['compact'],
		)
	);

	return ob_get_clean();
}
add_shortcode( 'invergis_contact_form', 'invergis_contact_form_shortcode' );

/**
 * The current request URL, used as the post-submit redirect target.
 *
 * @return string
 */
function invergis_current_url() {
	if ( is_singular() ) {
		return get_permalink();
	}

	return home_url( add_query_arg( array() ) );
}

/**
 * Read back the state of a redirected submission.
 *
 * @return array{status:string,errors:string[],error_fields:string[],values:array<string,string>}
 */
function invergis_form_state() {
	$state = array(
		'status'       => '',
		'errors'       => array(),
		'error_fields' => array(),
		'values'       => array(),
	);

	// phpcs:disable WordPress.Security.NonceVerification.Recommended -- Read-only display of a redirect result.
	if ( isset( $_GET['inquiry'] ) && 'sent' === $_GET['inquiry'] ) {
		$state['status'] = 'sent';
		return $state;
	}

	if ( empty( $_GET['inquiry_token'] ) ) {
		return $state;
	}

	$token = sanitize_key( wp_unslash( $_GET['inquiry_token'] ) );
	// phpcs:enable WordPress.Security.NonceVerification.Recommended

	$stored = get_transient( 'invergis_inquiry_' . $token );
	if ( ! is_array( $stored ) ) {
		return $state;
	}

	delete_transient( 'invergis_inquiry_' . $token );

	return wp_parse_args( $stored, $state );
}

/**
 * Handle an inquiry submission.
 */
function invergis_handle_inquiry() {
	$redirect = isset( $_POST['invergis_redirect'] ) ? esc_url_raw( wp_unslash( $_POST['invergis_redirect'] ) ) : home_url( '/' );
	$redirect = wp_validate_redirect( $redirect, home_url( '/' ) );

	$nonce = isset( $_POST['invergis_inquiry_nonce'] ) ? sanitize_text_field( wp_unslash( $_POST['invergis_inquiry_nonce'] ) ) : '';
	if ( ! wp_verify_nonce( $nonce, 'invergis_inquiry' ) ) {
		invergis_inquiry_redirect( $redirect, array( __( 'Your session expired. Please try again.', 'invergis' ) ), array(), array() );
	}

	// Honeypot and minimum completion time: both are bot tells, and both are
	// answered with the same generic message so a bot learns nothing.
	$trap    = isset( $_POST['invergis_website'] ) ? trim( (string) wp_unslash( $_POST['invergis_website'] ) ) : '';
	$started = isset( $_POST['invergis_started'] ) ? absint( $_POST['invergis_started'] ) : 0;

	if ( '' !== $trap || ( $started && ( time() - $started ) < 3 ) ) {
		invergis_inquiry_redirect( $redirect, array( __( 'Your inquiry could not be verified. Please try again.', 'invergis' ) ), array(), array() );
	}

	if ( ! invergis_inquiry_rate_ok() ) {
		invergis_inquiry_redirect( $redirect, array( __( 'Too many submissions from this connection. Please try again later.', 'invergis' ) ), array(), array() );
	}

	$fields = invergis_form_fields();
	$values = array();
	$errors = array();
	$bad    = array();

	foreach ( $fields as $name => $field ) {
		$raw = isset( $_POST[ $name ] ) ? wp_unslash( $_POST[ $name ] ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Sanitized below per type.

		switch ( $field['type'] ) {
			case 'email':
				$value = sanitize_email( $raw );
				if ( $value && ! is_email( $value ) ) {
					$value = '';
				}
				break;
			case 'textarea':
				$value = sanitize_textarea_field( $raw );
				break;
			case 'select':
				$value = array_key_exists( $raw, $field['choices'] ) ? sanitize_text_field( $raw ) : '';
				break;
			case 'tel':
				$value = preg_replace( '/[^0-9+()\-.\s]/', '', sanitize_text_field( $raw ) );
				break;
			default:
				$value = sanitize_text_field( $raw );
		}

		$value = is_string( $value ) ? trim( $value ) : '';

		if ( $field['required'] && '' === $value ) {
			$bad[] = $name;
			/* translators: %s: form field label. */
			$errors[] = sprintf( __( '%s is required.', 'invergis' ), $field['label'] );
		}

		$values[ $name ] = $value;
	}

	if ( strlen( $values['message'] ) > 5000 ) {
		$values['message'] = substr( $values['message'], 0, 5000 );
	}

	if ( ! invergis_verify_recaptcha() ) {
		$errors[] = __( 'Verification failed. Please reload the page and try again.', 'invergis' );
	}

	if ( $errors ) {
		invergis_inquiry_redirect( $redirect, $errors, $bad, $values );
	}

	/**
	 * Filter whether a submission that passed every check is spam.
	 *
	 * The theme's own defences have already run. This is where a spam service
	 * gives its verdict; the theme ships a CleanTalk bridge on it. Answered with
	 * the same generic message as the honeypot, so a bot learns nothing from the
	 * difference.
	 *
	 * @param bool  $is_spam Whether the submission is spam. Default false.
	 * @param array $values  Sanitized submission values.
	 */
	if ( apply_filters( 'invergis_inquiry_is_spam', false, $values ) ) {
		invergis_inquiry_redirect( $redirect, array( __( 'Your inquiry could not be verified. Please try again.', 'invergis' ) ), array(), array() );
	}

	$inquiry_id = invergis_store_inquiry( $values );
	invergis_notify_inquiry( $values, $inquiry_id );

	/**
	 * Fires after an inquiry has been stored and the notification attempted.
	 *
	 * @param array $values     Sanitized submission values.
	 * @param int   $inquiry_id Stored inquiry post ID, or 0 on failure.
	 */
	do_action( 'invergis_inquiry_submitted', $values, $inquiry_id );

	wp_safe_redirect( add_query_arg( 'inquiry', 'sent', $redirect ) . '#inquiry-status' );
	exit;
}
add_action( 'admin_post_invergis_inquiry', 'invergis_handle_inquiry' );
add_action( 'admin_post_nopriv_invergis_inquiry', 'invergis_handle_inquiry' );

/**
 * Redirect back to the form carrying errors and previously entered values.
 *
 * @param string   $redirect Redirect target.
 * @param string[] $errors   Human-readable errors.
 * @param string[] $bad      Field names that failed.
 * @param array    $values   Submitted values to repopulate.
 */
function invergis_inquiry_redirect( $redirect, $errors, $bad, $values ) {
	$token = wp_generate_password( 20, false, false );

	set_transient(
		'invergis_inquiry_' . $token,
		array(
			'status'       => 'error',
			'errors'       => $errors,
			'error_fields' => $bad,
			'values'       => $values,
		),
		10 * MINUTE_IN_SECONDS
	);

	wp_safe_redirect( add_query_arg( 'inquiry_token', $token, $redirect ) . '#inquiry-status' );
	exit;
}

/**
 * Allow five submissions per IP per hour.
 *
 * @return bool
 */
function invergis_inquiry_rate_ok() {
	$ip = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';

	if ( ! $ip ) {
		return true;
	}

	$key   = 'invergis_rate_' . md5( $ip );
	$count = (int) get_transient( $key );

	if ( $count >= 5 ) {
		return false;
	}

	set_transient( $key, $count + 1, HOUR_IN_SECONDS );

	return true;
}

/**
 * Verify a reCAPTCHA v3 token when keys are configured.
 *
 * @return bool True when verification passes or is not configured.
 */
function invergis_verify_recaptcha() {
	$secret = invergis_mod( 'recaptcha_secret_key', '' );
	$site   = invergis_mod( 'recaptcha_site_key', '' );

	if ( ! $secret || ! $site ) {
		return true;
	}

	$token = isset( $_POST['invergis_recaptcha_token'] ) ? sanitize_text_field( wp_unslash( $_POST['invergis_recaptcha_token'] ) ) : '';
	if ( ! $token ) {
		return false;
	}

	$response = wp_remote_post(
		'https://www.google.com/recaptcha/api/siteverify',
		array(
			'timeout' => 8,
			'body'    => array(
				'secret'   => $secret,
				'response' => $token,
			),
		)
	);

	if ( is_wp_error( $response ) ) {
		// Do not lose a genuine lead because the verification endpoint is down.
		return true;
	}

	$body = json_decode( wp_remote_retrieve_body( $response ), true );

	if ( ! is_array( $body ) || empty( $body['success'] ) ) {
		return false;
	}

	$score = isset( $body['score'] ) ? (float) $body['score'] : 1.0;

	/**
	 * Filter the minimum acceptable reCAPTCHA v3 score.
	 *
	 * @param float $threshold Score between 0 and 1.
	 */
	return $score >= (float) apply_filters( 'invergis_recaptcha_threshold', 0.5 );
}

/**
 * Store the inquiry so a mail failure never loses a lead.
 *
 * @param array $values Sanitized values.
 * @return int Post ID, or 0 on failure.
 */
function invergis_store_inquiry( $values ) {
	$title = sprintf(
		/* translators: 1: submitter name, 2: company name. */
		__( '%1$s — %2$s', 'invergis' ),
		trim( $values['first_name'] . ' ' . $values['last_name'] ),
		$values['company']
	);

	$post_id = wp_insert_post(
		array(
			'post_type'   => 'inquiry',
			'post_status' => 'private',
			'post_title'  => $title,
			'meta_input'  => array(
				'_invergis_inquiry_first_name' => $values['first_name'],
				'_invergis_inquiry_last_name'  => $values['last_name'],
				'_invergis_inquiry_company'    => $values['company'],
				'_invergis_inquiry_email'      => $values['email'],
				'_invergis_inquiry_phone'      => $values['phone'],
				'_invergis_inquiry_industry'   => $values['industry'],
				'_invergis_inquiry_service'    => $values['service'],
				'_invergis_inquiry_message'    => $values['message'],
			),
		),
		true
	);

	return is_wp_error( $post_id ) ? 0 : (int) $post_id;
}

/**
 * Email the inquiry to the configured recipient.
 *
 * @param array $values     Sanitized values.
 * @param int   $inquiry_id Stored inquiry ID.
 * @return bool
 */
function invergis_notify_inquiry( $values, $inquiry_id ) {
	$recipient = invergis_mod( 'form_recipient', '' );
	if ( ! $recipient || ! is_email( $recipient ) ) {
		$recipient = get_option( 'admin_email' );
	}

	$name    = trim( $values['first_name'] . ' ' . $values['last_name'] );
	$subject = sprintf(
		/* translators: 1: site name, 2: company name. */
		__( '[%1$s] New inquiry from %2$s', 'invergis' ),
		get_bloginfo( 'name' ),
		$values['company'] ? $values['company'] : $name
	);

	$service  = invergis_get_record( $values['service'], 'service' );
	$industry = invergis_get_record( $values['industry'], 'industry' );

	$lines = array(
		__( 'A new inquiry was submitted.', 'invergis' ),
		'',
		sprintf( '%s: %s', __( 'Name', 'invergis' ), $name ),
		sprintf( '%s: %s', __( 'Company', 'invergis' ), $values['company'] ),
		sprintf( '%s: %s', __( 'Email', 'invergis' ), $values['email'] ),
		sprintf( '%s: %s', __( 'Phone', 'invergis' ), $values['phone'] ),
		sprintf( '%s: %s', __( 'Industry', 'invergis' ), $industry ? $industry['title'] : $values['industry'] ),
		sprintf( '%s: %s', __( 'Service', 'invergis' ), $service ? $service['title'] : $values['service'] ),
		'',
		__( 'Message:', 'invergis' ),
		$values['message'],
	);

	if ( $inquiry_id ) {
		$lines[] = '';
		$lines[] = sprintf( '%s: %s', __( 'Record', 'invergis' ), get_edit_post_link( $inquiry_id, 'raw' ) );
	}

	// Values are sanitized with sanitize_text_field / sanitize_email, which strip
	// the line breaks a header-injection attempt would need.
	$headers = array(
		'Content-Type: text/plain; charset=UTF-8',
		sprintf( 'Reply-To: %s <%s>', $name, $values['email'] ),
	);

	return wp_mail( $recipient, $subject, implode( "\n", $lines ), $headers );
}

/**
 * Show the submitted details on the inquiry edit screen.
 */
function invergis_inquiry_meta_box() {
	add_meta_box(
		'invergis-inquiry-detail',
		__( 'Submission', 'invergis' ),
		'invergis_render_inquiry_detail',
		'inquiry',
		'normal',
		'high'
	);
}
add_action( 'add_meta_boxes', 'invergis_inquiry_meta_box' );

/**
 * Render the read-only inquiry detail table.
 *
 * @param WP_Post $post Inquiry post.
 */
function invergis_render_inquiry_detail( $post ) {
	$rows = array(
		__( 'First name', 'invergis' ) => '_invergis_inquiry_first_name',
		__( 'Last name', 'invergis' )  => '_invergis_inquiry_last_name',
		__( 'Company', 'invergis' )    => '_invergis_inquiry_company',
		__( 'Email', 'invergis' )      => '_invergis_inquiry_email',
		__( 'Phone', 'invergis' )      => '_invergis_inquiry_phone',
		__( 'Industry', 'invergis' )   => '_invergis_inquiry_industry',
		__( 'Service', 'invergis' )    => '_invergis_inquiry_service',
		__( 'Message', 'invergis' )    => '_invergis_inquiry_message',
	);

	echo '<table class="widefat striped"><tbody>';
	foreach ( $rows as $label => $meta_key ) {
		printf(
			'<tr><th style="width:180px">%s</th><td>%s</td></tr>',
			esc_html( $label ),
			nl2br( esc_html( (string) get_post_meta( $post->ID, $meta_key, true ) ) )
		);
	}
	echo '</tbody></table>';
}
