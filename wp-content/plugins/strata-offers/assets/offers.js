/*
 * Offers on the product page. Prices shown here are a preview; the server
 * works out what the customer pays.
 */
( function () {
	'use strict';
	var cfg = window.strataOffers || {};
	var all = function ( sel, root ) { return Array.prototype.slice.call( ( root || document ).querySelectorAll( sel ) ); };

	function money( value ) {
		var fixed = Math.abs( value ).toFixed( cfg.decimals ).split( '.' );
		var text = fixed[ 0 ].replace( /\B(?=(\d{3})+(?!\d))/g, cfg.comma ) + ( fixed[ 1 ] ? cfg.point + fixed[ 1 ] : '' );
		return cfg.format.replace( '%1$s', cfg.symbol ).replace( '%2$s', text );
	}
	function round( value ) {
		var f = Math.pow( 10, cfg.decimals );
		return Math.round( ( value + 1e-9 ) * f ) / f;
	}

	/* Quantity steps: the cards set the quantity field and follow it. */
	all( '[data-steps]' ).forEach( function ( box ) {
		var form = box.closest( 'form' );
		var input = form && form.querySelector( 'input.qty, .quantity__input, input[name="quantity"]' );
		var cards = all( '[data-step]', box );
		if ( ! input ) { return; }
		var unit = parseFloat( box.getAttribute( 'data-price' ) ) || 0;
		// The Strata theme shows the price in the button: make it the price of the chosen quantity.
		function button( qty, card ) {
			var out = form.querySelector( '.single_add_to_cart_button .atc-price' );
			if ( out && unit && ! form.querySelector( '#product-addons-total' ) ) { out.textContent = money( qty * round( unit * ( 1 - ( card ? card.getAttribute( 'data-percent' ) : 0 ) / 100 ) ) ); }
		}
		function follow() {
			var qty = parseFloat( input.value ) || 1;
			var on = null;
			cards.forEach( function ( card ) { if ( qty >= parseInt( card.value, 10 ) ) { on = card; } } );
			if ( on ) { on.checked = true; }
			button( qty, on );
		}
		function paint( price ) {
			unit = price;
			setTimeout( follow );
			cards.forEach( function ( card ) {
				var out = card.parentNode.querySelector( '[data-step-price]' );
				out.textContent = price ? money( card.value * round( price * ( 1 - card.getAttribute( 'data-percent' ) / 100 ) ) ) : '';
			} );
		}
		cards.forEach( function ( card ) {
			card.addEventListener( 'change', function () {
				input.value = card.value;
				input.dispatchEvent( new Event( 'input', { bubbles: true } ) );
				input.dispatchEvent( new Event( 'change', { bubbles: true } ) );
				if ( window.Strata && window.Strata.refreshSteppers ) { window.Strata.refreshSteppers( form ); }
			} );
		} );
		input.addEventListener( 'input', follow );
		input.addEventListener( 'change', follow );
		if ( form.classList.contains( 'variations_form' ) ) {
			var listen = function () {
				window.jQuery( form )
					.on( 'found_variation', function ( e, variation ) { paint( variation.display_price ); } )
					.on( 'reset_data', function () { paint( 0 ); } );
			};
			if ( window.jQuery ) { listen(); } else { window.addEventListener( 'load', function () { if ( window.jQuery ) { listen(); } } ); }
		}
		follow();
		window.addEventListener( 'load', follow );
	} );

	/* Sets: bought together, and fixed bundles. */
	function post( data ) {
		if ( window.Strata && window.Strata.post ) { return window.Strata.post( 'strata_offers_add', data ); }
		var body = new FormData();
		Object.keys( data ).forEach( function ( k ) { body.append( k, data[ k ] ); } );
		body.append( '_strata_nonce', cfg.nonce );
		return fetch( cfg.url, { method: 'POST', body: body, credentials: 'same-origin' } ).then( function ( r ) { return r.json(); } );
	}
	function added( data, button ) {
		var S = window.Strata;
		if ( ! S || ! S.applyFragments ) { window.location.href = cfg.cart; return; }
		S.applyFragments( data );
		if ( window.jQuery ) { window.jQuery( document.body ).trigger( 'added_to_cart', [ data.fragments, data.cart_hash, window.jQuery( button ) ] ); }
		if ( document.getElementById( 'CartDrawer' ) && S.openDrawer ) { S.openDrawer( 'CartDrawer', button ); } else if ( S.toast ) { S.toast( data.message ); }
	}
	all( '[data-set]' ).forEach( function ( box ) {
		var items = all( '[data-set-item]', box ).map( function ( el ) {
			return { el: el, tick: el.querySelector( '[data-set-tick]' ), choice: el.querySelector( '[data-set-choice]' ), qty: parseInt( el.getAttribute( 'data-qty' ), 10 ) || 1 };
		} );
		var button = box.querySelector( '[data-set-add]' );
		var error = box.querySelector( '[data-set-error]' );
		var old = box.querySelector( '[data-set-old]' );
		var save = box.querySelector( '[data-set-save]' );
		var min = parseInt( box.getAttribute( 'data-min' ), 10 ) || 1;
		function option( item ) { return item.choice ? item.choice.options[ item.choice.selectedIndex ] : null; }
		function price( item ) { return parseFloat( ( option( item ) || item.el ).getAttribute( 'data-price' ) ) || 0; }
		function chosen() { return items.filter( function ( item ) { return ! item.tick || item.tick.checked; } ); }
		function update() {
			var picked = chosen();
			var full = 0;
			var total = 0;
			var percent = parseFloat( box.getAttribute( 'data-percent' ) ) || 0;
			items.forEach( function ( item ) {
				item.el.classList.toggle( 'is-off', picked.indexOf( item ) < 0 );
				item.el.querySelector( '[data-set-item-price]' ).textContent = money( price( item ) );
			} );
			picked.forEach( function ( item ) {
				full += price( item ) * item.qty;
				total += ( box.getAttribute( 'data-set' ) === 'together' ? round( price( item ) * ( 1 - percent / 100 ) ) : price( item ) * ( 1 - percent / 100 ) ) * item.qty;
			} );
			if ( box.hasAttribute( 'data-price' ) ) { total = Math.min( full, parseFloat( box.getAttribute( 'data-price' ) ) ); }
			if ( picked.length < min ) { total = full; }
			total = round( total );
			var less = round( full - total );
			box.querySelector( '[data-set-total]' ).textContent = money( total );
			old.textContent = money( full );
			old.hidden = save.hidden = less <= 0;
			box.querySelector( '[data-set-saved]' ).textContent = money( less );
			button.disabled = picked.length < min;
		}
		items.forEach( function ( item ) {
			if ( item.tick ) { item.tick.addEventListener( 'change', update ); }
			if ( item.choice ) { item.choice.addEventListener( 'change', update ); }
		} );
		function busy( on ) {
			if ( window.Strata && window.Strata.setBusy ) { window.Strata.setBusy( button, on ); } else { button.disabled = on; }
		}
		function fail( message ) { error.textContent = message || cfg.error; error.hidden = false; }
		button.addEventListener( 'click', function () {
			if ( button.getAttribute( 'aria-busy' ) === 'true' ) { return; }
			error.hidden = true;
			busy( true );
			post( {
				type: box.getAttribute( 'data-set' ),
				source: box.getAttribute( 'data-source' ),
				items: JSON.stringify( chosen().map( function ( item ) {
					var o = option( item );
					return { id: item.el.getAttribute( 'data-id' ), variation: o ? o.value : 0, attributes: o ? JSON.parse( o.getAttribute( 'data-attributes' ) ) : {} };
				} ) )
			} ).then( function ( json ) {
				busy( false );
				if ( json && json.success ) { added( json.data, button ); } else { fail( json && json.data && json.data.message ); }
			} ).catch( function () { busy( false ); fail(); } );
		} );
		update();
	} );
}() );
