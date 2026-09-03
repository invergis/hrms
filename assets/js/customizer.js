/**
 * Customizer live preview bindings.
 */
( function ( api ) {
	'use strict';

	function bindText( setting, selector ) {
		api( setting, function ( value ) {
			value.bind( function ( to ) {
				document.querySelectorAll( selector ).forEach( function ( node ) {
					node.textContent = to;
				} );
			} );
		} );
	}

	bindText( 'blogname', '.site-branding__name, .site-footer__wordmark' );
	bindText( 'invergis_hero_eyebrow', '.hero__eyebrow' );
	bindText( 'invergis_hero_title', '.hero__title' );
	bindText( 'invergis_hero_text', '.hero__lead' );
	bindText( 'invergis_intro_heading', '.section-intro__heading' );
	bindText( 'invergis_intro_text', '.section-intro__text' );
	bindText( 'invergis_services_heading', '.section--services .section-header__heading' );
	bindText( 'invergis_ai_heading', '.section-ai__heading' );
	bindText( 'invergis_ai_text', '.section-ai__text' );
	bindText( 'invergis_why_heading', '.section--why .section-header__heading' );
	bindText( 'invergis_industries_heading', '.section--industries .section-header__heading' );
	bindText( 'invergis_approach_heading', '.section--approach .section-header__heading' );
	bindText( 'invergis_insights_heading', '.section--insights .section-header__heading' );
	bindText( 'invergis_cta_heading', '.cta-band__heading' );
	bindText( 'invergis_cta_text', '.cta-band__text' );
	bindText( 'invergis_mega_heading', '.mega__col--nav .mega__eyebrow' );
	bindText( 'invergis_mega_description', '.mega__description' );
}( wp.customize ) );
