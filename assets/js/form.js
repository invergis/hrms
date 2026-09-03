/**
 * Inquiry form: inline validation and reCAPTCHA token injection.
 *
 * Every rule here is repeated server-side; this layer only saves the visitor a
 * round trip.
 */
( function () {
	'use strict';

	var config = window.invergisForm || {};
	var messages = config.messages || {};
	var freeDomains = config.blockedDomains || [];
	var form = document.querySelector( '.inquiry__form' );

	if ( ! form ) {
		return;
	}

	function fieldWrapper( field ) {
		return field.closest( '.inquiry__field' );
	}

	function setError( field, message ) {
		var wrapper = fieldWrapper( field );

		if ( ! wrapper ) {
			return;
		}

		wrapper.classList.add( 'has-error' );
		field.setAttribute( 'aria-invalid', 'true' );

		var errorId = field.id + '-error';
		var node = document.getElementById( errorId );

		if ( ! node ) {
			node = document.createElement( 'span' );
			node.className = 'inquiry__error';
			node.id = errorId;
			wrapper.appendChild( node );
		}

		node.textContent = message;
		field.setAttribute( 'aria-describedby', errorId );
	}

	function clearError( field ) {
		var wrapper = fieldWrapper( field );

		if ( ! wrapper ) {
			return;
		}

		wrapper.classList.remove( 'has-error' );
		field.removeAttribute( 'aria-invalid' );

		var node = document.getElementById( field.id + '-error' );
		if ( node && ! node.classList.contains( 'inquiry__note' ) ) {
			node.remove();
		}
	}

	function isEmail( value ) {
		return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test( value );
	}

	function validate( field ) {
		var value = ( field.value || '' ).trim();

		if ( field.hasAttribute( 'required' ) && '' === value ) {
			setError( field, messages.required || 'This field is required.' );
			return false;
		}

		if ( 'email' === field.type && '' !== value && ! isEmail( value ) ) {
			setError( field, messages.email || 'Enter a valid email address.' );
			return false;
		}

		if ( 'tel' === field.type && '' !== value && ! /^[0-9+()\-.\s]{7,}$/.test( value ) ) {
			setError( field, messages.phone || 'Enter a valid phone number.' );
			return false;
		}

		clearError( field );

		// A free-mail address is a hint, not a blocker: plenty of legitimate
		// enquiries arrive from one.
		if ( 'email' === field.type && '' !== value ) {
			var domain = value.split( '@' ).pop().toLowerCase();

			if ( freeDomains.indexOf( domain ) !== -1 ) {
				var wrapper = fieldWrapper( field );

				if ( wrapper && ! wrapper.querySelector( '.inquiry__note' ) ) {
					var note = document.createElement( 'span' );
					note.className = 'inquiry__error inquiry__note';
					note.style.color = 'var(--iv-muted)';
					note.textContent = messages.business || 'A company email address helps us route your inquiry.';
					wrapper.appendChild( note );
				}
			} else {
				var existing = fieldWrapper( field ) && fieldWrapper( field ).querySelector( '.inquiry__note' );
				if ( existing ) {
					existing.remove();
				}
			}
		}

		return true;
	}

	var fields = Array.prototype.slice.call( form.querySelectorAll( 'input, select, textarea' ) ).filter( function ( field ) {
		return 'hidden' !== field.type && ! field.closest( '.inquiry__trap' );
	} );

	fields.forEach( function ( field ) {
		field.addEventListener( 'blur', function () {
			validate( field );
		} );

		field.addEventListener( 'input', function () {
			if ( fieldWrapper( field ) && fieldWrapper( field ).classList.contains( 'has-error' ) ) {
				validate( field );
			}
		} );
	} );

	form.addEventListener( 'submit', function ( event ) {
		var firstInvalid = null;

		fields.forEach( function ( field ) {
			if ( ! validate( field ) && ! firstInvalid ) {
				firstInvalid = field;
			}
		} );

		if ( firstInvalid ) {
			event.preventDefault();
			firstInvalid.focus();
			return;
		}

		var submit = form.querySelector( 'button[type="submit"]' );

		if ( window.invergisRecaptchaKey && window.grecaptcha ) {
			event.preventDefault();

			if ( submit ) {
				submit.disabled = true;
			}

			window.grecaptcha.ready( function () {
				window.grecaptcha
					.execute( window.invergisRecaptchaKey, { action: 'inquiry' } )
					.then( function ( token ) {
						var field = form.querySelector( 'input[name="invergis_recaptcha_token"]' );

						if ( field ) {
							field.value = token;
						}

						form.submit();
					} )
					.catch( function () {
						// Never trap a genuine visitor behind a failed challenge.
						form.submit();
					} );
			} );

			return;
		}

		if ( submit ) {
			submit.disabled = true;
			submit.classList.add( 'is-busy' );
		}
	} );

	// Bring the visitor to the result banner after a redirect. The banner only
	// exists on a page rendered after a submission, so this never steals focus
	// from someone arriving on the page normally.
	var banner = document.getElementById( 'inquiry-status' );

	if ( banner ) {
		banner.focus();
	}
}() );
