/* Half-price accessories in the side cart. The server decides the price. */
( function () {
	'use strict';
	var busy = false;
	// Tells screen readers what happened; the new cart line shows it to everyone else.
	var status = document.createElement( 'div' );
	status.className = 'visually-hidden';
	status.setAttribute( 'role', 'status' );
	document.body.appendChild( status );

	document.addEventListener( 'click', function ( e ) {
		var button = e.target.closest( '[data-mz-addon]' );
		var S = window.Strata;
		if ( ! button || busy || ! S || ! S.post ) { return; }
		busy = true;
		button.setAttribute( 'aria-busy', 'true' );
		var list = button.closest( '.mz-addons__list' );
		var scroll = button.closest( '.mini-cart__scroll' );
		var top = scroll ? scroll.scrollTop : 0;
		var left = list ? list.scrollLeft : 0;

		S.post( 'strata_preview_addon', { product: button.getAttribute( 'data-mz-addon' ) } ).then( function ( json ) {
			var data = ( json && json.data ) || {};
			S.applyFragments( data );
			if ( json.success ) {
				( document.getElementById( 'CartDrawer' ) || document.body ).appendChild( status );
				status.textContent = '';
				setTimeout( function () { status.textContent = data.message; }, 100 );
			} else if ( S.toast ) {
				S.toast( data.message, 'error' );
			}
			// The side cart was redrawn: stay where the customer was.
			var next = document.querySelector( '#CartDrawer .mini-cart__scroll' );
			var row = document.querySelector( '#CartDrawer .mz-addons__list' );
			if ( next ) { next.scrollTop = top; }
			if ( row ) { row.scrollLeft = left; }
			var focus = document.querySelector( '#CartDrawer [data-mz-addon]' ) || document.querySelector( '#CartDrawer .mini-cart__buttons a' );
			if ( focus ) { focus.focus( { preventScroll: true } ); }
		} ).catch( function () {
			button.removeAttribute( 'aria-busy' );
			if ( S.toast ) { S.toast( ( window.strataConfig && window.strataConfig.i18n && window.strataConfig.i18n.error ) || 'Error', 'error' ); }
		} ).then( function () { busy = false; } );
	} );
}() );
