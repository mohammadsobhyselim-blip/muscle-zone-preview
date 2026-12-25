/* Look-only copy of the store: anything that needs the real shop shows a message instead. */
( function () {
	var lastTouch = 0, timer;
	function say() {
		var ar = document.documentElement.lang.indexOf( 'ar' ) === 0;
		var box = document.getElementById( 'static-copy-note' );
		if ( ! box ) {
			box = document.createElement( 'div' );
			box.id = 'static-copy-note';
			box.setAttribute( 'role', 'status' );
			box.style.cssText = 'position:fixed;z-index:2147483647;inset-inline:16px;bottom:96px;margin:auto;max-width:420px;padding:14px 20px;border-radius:12px;background:#0b1f4b;color:#fff;font:500 15px/1.5 inherit;font-family:inherit;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.3)';
			( document.querySelector( 'dialog[open]' ) || document.body ).appendChild( box );
		}
		box.textContent = ar ? 'هذه نسخة للعرض فقط. هذه الميزة تعمل في المتجر الفعلي.' : 'This is a look-only copy. That feature works in the real store.';
		clearTimeout( timer );
		timer = setTimeout( function () { box.remove(); }, 3500 );
	}
	function needsStore( url ) {
		var u;
		try { u = new URL( url, location.href ); } catch ( e ) { return false; }
		return u.origin === location.origin && ( /[?&](?!ver=)[^=&]+/.test( u.search ) || /\/(wp-json|wp-admin|wp-login\.php)/.test( u.pathname ) );
	}
	[ 'pointerdown', 'keydown', 'input', 'change' ].forEach( function ( t ) {
		document.addEventListener( t, function () { lastTouch = Date.now(); }, true );
	} );
	document.addEventListener( 'click', function ( e ) {
		var a = e.target.closest && e.target.closest( 'a[href]' );
		if ( a && needsStore( a.href ) ) { e.preventDefault(); e.stopImmediatePropagation(); say(); }
	}, true );
	document.addEventListener( 'submit', function ( e ) { e.preventDefault(); e.stopImmediatePropagation(); say(); }, true );
	var realFetch = window.fetch;
	window.fetch = function ( input, init ) {
		var url = input && input.url ? input.url : String( input );
		var method = ( init && init.method ) || ( input && input.method ) || 'GET';
		if ( needsStore( url ) || method.toUpperCase() !== 'GET' ) {
			if ( Date.now() - lastTouch < 2000 ) { say(); }
			return Promise.resolve( new Response( '{}', { status: 503, headers: { 'Content-Type': 'application/json' } } ) );
		}
		return realFetch.apply( this, arguments );
	};
} )();
