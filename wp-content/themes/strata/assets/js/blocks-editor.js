/**
 * Strata section blocks: editor UI generated from the "control" keys in each
 * block.json. Blocks render on the server (ServerSideRender) so the editor
 * preview is the real front-end markup.
 */
( function ( wp, defs ) {
	'use strict';
	if ( ! wp || ! defs ) {
		return;
	}
	var el = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var __ = wp.i18n.__;
	var be = wp.blockEditor;
	var c = wp.components;
	var SSR = wp.serverSideRender;

	function imageControl( ctl, value, onChange ) {
		return el( be.MediaUploadCheck, null,
			el( be.MediaUpload, {
				allowedTypes: [ 'image' ],
				value: value || undefined,
				onSelect: function ( media ) { onChange( media.id ); },
				render: function ( obj ) {
					return el( 'div', { className: 'strata-media-control' },
						el( 'p', { className: 'components-base-control__label' }, ctl.label ),
						el( c.Button, { variant: 'secondary', onClick: obj.open }, value ? __( 'Replace image', 'strata' ) : __( 'Choose image', 'strata' ) ),
						value ? el( c.Button, { variant: 'link', isDestructive: true, onClick: function () { onChange( 0 ); } }, __( 'Remove', 'strata' ) ) : null,
						value ? el( 'p', null, '#' + value ) : null
					);
				}
			} )
		);
	}

	function galleryControl( ctl, value, onChange ) {
		var ids = ( value || '' ).split( ',' ).filter( Boolean ).map( Number );
		return el( be.MediaUploadCheck, null,
			el( be.MediaUpload, {
				allowedTypes: [ 'image' ],
				multiple: true,
				gallery: true,
				value: ids,
				onSelect: function ( media ) { onChange( media.map( function ( m ) { return m.id; } ).join( ',' ) ); },
				render: function ( obj ) {
					return el( 'div', { className: 'strata-media-control' },
						el( 'p', { className: 'components-base-control__label' }, ctl.label ),
						el( c.Button, { variant: 'secondary', onClick: obj.open }, ids.length ? __( 'Edit images', 'strata' ) + ' (' + ids.length + ')' : __( 'Choose images', 'strata' ) )
					);
				}
			} )
		);
	}

	// Products and categories come from the public Store API, cached per session.
	var cache = {};
	function storeFetch( path ) {
		if ( ! cache[ path ] ) {
			cache[ path ] = wp.apiFetch( { path: path } ).catch( function () { delete cache[ path ]; return []; } );
		}
		return cache[ path ];
	}

	function ProductPicker( props ) {
		var useState = wp.element.useState;
		var useEffect = wp.element.useEffect;
		var opts = useState( [] );
		var name = useState( '' );
		useEffect( function () {
			if ( ! props.value ) { name[ 1 ]( '' ); return; }
			storeFetch( '/wc/store/v1/products/' + props.value ).then( function ( p ) { name[ 1 ]( p && p.name ? p.name : '#' + props.value ); } );
		}, [ props.value ] );
		var current = props.value ? [ { value: String( props.value ), label: name[ 0 ] || '#' + props.value } ] : [];
		return el( c.ComboboxControl, {
			label: props.label,
			value: props.value ? String( props.value ) : null,
			options: current.concat( opts[ 0 ].filter( function ( o ) { return o.value !== String( props.value ); } ) ),
			onFilterValueChange: function ( q ) {
				if ( ! q || q.length < 2 ) { return; }
				storeFetch( '/wc/store/v1/products?per_page=20&search=' + encodeURIComponent( q ) ).then( function ( list ) {
					opts[ 1 ]( ( list || [] ).map( function ( p ) { return { value: String( p.id ), label: p.name + ( p.sku ? ' (' + p.sku + ')' : '' ) }; } ) );
				} );
			},
			onChange: function ( v ) { props.onChange( parseInt( v, 10 ) || 0 ); },
			help: __( 'Type at least two letters of the product name or SKU.', 'strata' ),
			__nextHasNoMarginBottom: true
		} );
	}

	function CategoryPicker( props ) {
		var useState = wp.element.useState;
		var useEffect = wp.element.useEffect;
		var list = useState( [] );
		useEffect( function () {
			storeFetch( '/wc/store/v1/products/categories?per_page=100' ).then( function ( cats ) { list[ 1 ]( cats || [] ); } );
		}, [] );
		return el( c.SelectControl, {
			label: props.label,
			value: props.value || '',
			options: [ { value: '', label: __( '— Choose —', 'strata' ) } ].concat( list[ 0 ].map( function ( t ) { return { value: t.slug, label: t.name + ' (' + t.count + ')' }; } ) ),
			onChange: props.onChange,
			__nextHasNoMarginBottom: true
		} );
	}

	// A list of items (slides, quotes, hotspots…) edited as collapsible panels.
	function repeaterControl( ctl, value, onChange ) {
		var items = Array.isArray( value ) ? value : [];
		var max = ctl.max || 12;
		function change( next ) { onChange( next ); }
		function update( i, patch ) {
			change( items.map( function ( it, j ) { return j === i ? Object.assign( {}, it, patch ) : it; } ) );
		}
		function move( i, d ) {
			var next = items.slice();
			var t = next[ i ];
			next[ i ] = next[ i + d ];
			next[ i + d ] = t;
			change( next );
		}
		function blank() {
			var o = {};
			ctl.fields.forEach( function ( f ) { o[ f.name ] = f.default !== undefined ? f.default : ( f.type === 'number' || f.type === 'image' || f.type === 'product' || f.type === 'range' ? 0 : '' ); } );
			return o;
		}
		return el( 'div', { className: 'strata-repeater' },
			el( 'p', { className: 'components-base-control__label' }, ctl.label ),
			items.map( function ( item, i ) {
				var title = ( ctl.itemLabel || __( 'Item', 'strata' ) ) + ' ' + ( i + 1 );
				var first = ctl.fields[ 0 ] && item[ ctl.fields[ 0 ].name ];
				if ( first && typeof first === 'string' ) { title += ': ' + first.replace( /<[^>]+>/g, '' ).slice( 0, 28 ); }
				return el( c.PanelBody, { key: i, title: title, initialOpen: false, className: 'strata-repeater__item' },
					ctl.fields.map( function ( f ) {
						return control( f, item, function ( o ) { update( i, o ); } );
					} ),
					el( 'div', { className: 'strata-repeater__actions' },
						el( c.Button, { variant: 'tertiary', size: 'small', disabled: i === 0, onClick: function () { move( i, -1 ); } }, __( 'Move up', 'strata' ) ),
						el( c.Button, { variant: 'tertiary', size: 'small', disabled: i === items.length - 1, onClick: function () { move( i, 1 ); } }, __( 'Move down', 'strata' ) ),
						el( c.Button, { variant: 'tertiary', size: 'small', isDestructive: true, onClick: function () { change( items.filter( function ( x, j ) { return j !== i; } ) ); } }, __( 'Remove', 'strata' ) )
					)
				);
			} ),
			items.length < max ? el( c.Button, { variant: 'secondary', onClick: function () { change( items.concat( [ blank() ] ) ); } }, __( 'Add', 'strata' ) + ' ' + ( ctl.itemLabel || __( 'item', 'strata' ) ).toLowerCase() ) : null
		);
	}

	function control( ctl, attributes, setAttributes ) {
		var value = attributes[ ctl.name ];
		var set = function ( v ) { var o = {}; o[ ctl.name ] = v; setAttributes( o ); };
		var common = { key: ctl.name, label: ctl.label, help: ctl.help, __nextHasNoMarginBottom: true };
		switch ( ctl.type ) {
			case 'textarea':
				return el( c.TextareaControl, Object.assign( common, { value: value || '', onChange: set } ) );
			case 'url':
				return el( c.TextControl, Object.assign( common, { type: 'url', value: value || '', onChange: set } ) );
			case 'number':
				return el( c.TextControl, Object.assign( common, { type: 'number', value: value || 0, onChange: function ( v ) { set( parseInt( v, 10 ) || 0 ); } } ) );
			case 'range':
				return el( c.RangeControl, Object.assign( common, { value: value, min: ctl.min, max: ctl.max, onChange: set } ) );
			case 'toggle':
				return el( c.ToggleControl, Object.assign( common, { checked: !! value, onChange: set } ) );
			case 'select':
				return el( c.SelectControl, Object.assign( common, {
					value: value,
					onChange: set,
					options: Object.keys( ctl.options ).map( function ( k ) { return { value: k, label: ctl.options[ k ] }; } )
				} ) );
			case 'image':
				return el( 'div', { key: ctl.name }, imageControl( ctl, value, set ) );
			case 'gallery':
				return el( 'div', { key: ctl.name }, galleryControl( ctl, value, set ) );
			case 'product':
				return el( ProductPicker, { key: ctl.name, label: ctl.label, value: value, onChange: set } );
			case 'category':
				return el( CategoryPicker, { key: ctl.name, label: ctl.label, value: value, onChange: set } );
			case 'datetime':
				return el( c.TextControl, Object.assign( common, { type: 'datetime-local', value: value || '', onChange: set } ) );
			case 'repeater':
				return el( 'div', { key: ctl.name }, repeaterControl( ctl, value, set ) );
			default:
				return el( c.TextControl, Object.assign( common, { value: value || '', onChange: set } ) );
		}
	}

	Object.keys( defs ).forEach( function ( name ) {
		var def = defs[ name ];
		var panels = {};
		def.controls.forEach( function ( ctl ) {
			var p = ctl.panel || 'Settings';
			( panels[ p ] = panels[ p ] || [] ).push( ctl );
		} );

		wp.blocks.registerBlockType( name, {
			edit: function ( props ) {
				var blockProps = be.useBlockProps();
				var inspector = el( be.InspectorControls, null,
					Object.keys( panels ).map( function ( panel, i ) {
						return el( c.PanelBody, { key: panel, title: panel, initialOpen: i === 0 },
							panels[ panel ].map( function ( ctl ) { return control( ctl, props.attributes, props.setAttributes ); } )
						);
					} )
				);
				var hidden = props.attributes.enabled === false
					? el( c.Notice, { status: 'warning', isDismissible: false }, __( 'This section is hidden on the site.', 'strata' ) )
					: null;

				if ( def.inner ) {
					return el( 'div', blockProps, inspector, hidden,
						el( 'h2', { className: 'strata-editor-heading' }, props.attributes.heading ),
						el( be.InnerBlocks, { allowedBlocks: def.inner.allowed, template: def.inner.template } )
					);
				}
				// Not skipBlockSupportAttributes: it reads any attribute called "style"
				// as core's style object and spreads a value such as "simple" into
				// letters, so the preview request fails. Strata's blocks only
				// support an anchor and a class name, so dropping the class is enough.
				var previewAttributes = Object.assign( {}, props.attributes );
				delete previewAttributes.className;
				return el( 'div', blockProps, inspector, hidden,
					el( SSR, { block: name, attributes: previewAttributes } )
				);
			},
			save: function () {
				return def.inner ? el( be.InnerBlocks.Content ) : null;
			}
		} );
	} );
}( window.wp, window.strataBlocks ) );
