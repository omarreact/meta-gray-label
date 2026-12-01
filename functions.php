<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

function mgl1_setup() {
 add_theme_support( 'wp-block-styles' );
 add_theme_support( 'editor-styles' );
 add_theme_support( 'align-wide' );
}
add_action( 'after_setup_theme', 'mgl1_setup' );

function mgl1_assets() {
 $uri = get_theme_file_uri();
 wp_enqueue_style( 'mgl1-theme', $uri . '/theme-1/style.css', array(), '0.0.1' );
 wp_enqueue_style( 'mgl1-header', $uri . '/theme-1/header.css', array( 'mgl1-theme' ), '0.0.1' );
}
add_action( 'enqueue_block_assets', 'mgl1_assets' );
add_action( 'wp_enqueue_scripts', function() {
 wp_enqueue_script( 'mgl1-runtime', get_theme_file_uri( 'theme-1/wp-runtime.js' ), array(), '0.0.1', true );
} );
add_action( 'wp_head', function(){ echo "<script>document.documentElement.setAttribute('data-bs-theme','dark');</script>\n"; }, 1 );
add_filter( 'body_class', function( $classes ) { if ( is_front_page() ) $classes[] = 'fxh-page'; return $classes; } );

function mgl1_resolve( $text, $ids = array() ) {
 $text = str_replace( '%%MGL_ASSET%%', esc_url( get_theme_file_uri() ), $text );
 return preg_replace_callback( '/%%MGL_PAGE:([a-z0-9-]+)%%/', function( $m ) use ( $ids ) {
  if ( $m[1] === 'home' ) return esc_url( home_url( '/' ) );
  $id = isset( $ids[$m[1]] ) ? $ids[$m[1]] : 0;
  if ( ! $id ) { $page = get_page_by_path( $m[1] ); $id = $page ? $page->ID : 0; }
  return $id ? esc_url( get_permalink( $id ) ) : esc_url( home_url( '/' . $m[1] . '/' ) );
 }, $text );
}
add_filter( 'render_block', function( $html ) { return strpos( $html, '%%MGL_' ) === false ? $html : mgl1_resolve( $html ); } );

function mgl1_data() {
 $raw = file_get_contents( get_theme_file_path( 'data/pages.json' ) );
 $data = json_decode( $raw, true );
 return is_array( $data ) && isset( $data['pages'] ) ? $data : array( 'pages' => array() );
}
add_action( 'after_switch_theme', function() { set_transient( 'mgl1_activation_redirect', 1, 120 ); } );
add_action( 'admin_init', function() {
 if ( get_transient( 'mgl1_activation_redirect' ) && current_user_can( 'edit_theme_options' ) && ! wp_doing_ajax() && ! is_network_admin() ) {
  delete_transient( 'mgl1_activation_redirect' );
  wp_safe_redirect( admin_url( 'themes.php?page=mgl1-setup' ) ); exit;
 }
} );
add_action( 'admin_menu', function() { add_theme_page( 'Theme 1 Design Setup', 'Theme 1 Design Setup', 'edit_theme_options', 'mgl1-setup', 'mgl1_setup_screen' ); } );
function mgl1_setup_screen() {
 if ( ! current_user_can( 'edit_theme_options' ) ) return;
 $data = mgl1_data();
 echo '<div class="wrap"><h1>Meta Grey Label — Theme 1 Design Setup</h1><p>Import the 58 source pages and retained legacy articles into the native block editor. Existing pages are not overwritten. Importing sets the homepage if a new homepage is created or a previous imported homepage exists.</p>';
 if ( isset( $_GET['imported'] ) ) echo '<div class="notice notice-info"><p>' . esc_html( sprintf( 'Created %d pages; skipped %d existing pages; %d errors.', absint( $_GET['imported'] ), absint( $_GET['skipped'] ?? 0 ), absint( $_GET['errors'] ?? 0 ) ) ) . '</p></div>';
 echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="mgl1_import">';
 wp_nonce_field( 'mgl1_import' );
 submit_button( 'Import Meta Grey Label' );
 echo '</form><p><a href="' . esc_url( admin_url( 'site-editor.php' ) ) . '">Open Site Editor</a> · <a href="' . esc_url( admin_url( 'edit.php?post_type=page' ) ) . '">Edit Pages</a></p><p>Contact forms prepare a local brief only. Configure an authenticated delivery service separately.</p></div>';
}
add_action( 'admin_post_mgl1_import', 'mgl1_import' );
function mgl1_import() {
 if ( ! current_user_can( 'edit_theme_options' ) || ! current_user_can( 'publish_pages' ) || ! current_user_can( 'unfiltered_html' ) ) wp_die( 'An administrator with unfiltered HTML permission is required.' );
 check_admin_referer( 'mgl1_import' );
 if ( get_transient( 'mgl1_import_lock' ) ) wp_die( 'Import already in progress.' );
 set_transient( 'mgl1_import_lock', 1, 300 );
 $data = mgl1_data(); $ids = array(); $created = array(); $skipped = 0; $errors = 0;
 foreach ( $data['pages'] as $row ) {
  $slug = sanitize_title( $row['slug'] );
  $existing = get_page_by_path( $slug );
  if ( $existing ) { $ids[$slug] = $existing->ID; $skipped++; continue; }
  $id = wp_insert_post( array( 'post_type'=>'page', 'post_status'=>'draft', 'post_title'=>$row['title'], 'post_name'=>$slug, 'post_content'=>'', 'post_excerpt'=>$row['description'] ?? '' ), true );
  if ( is_wp_error( $id ) || ! $id ) { $errors++; continue; }
  $ids[$slug] = $id; $created[$slug] = $id;
  update_post_meta( $id, '_mgl1_imported', '1' );
 }
 $published = 0;
 foreach ( $data['pages'] as $row ) {
  $slug = sanitize_title( $row['slug'] );
  if ( ! isset( $created[$slug] ) ) continue;
  $id = $created[$slug];
  $result = wp_update_post( array( 'ID'=>$id, 'post_content'=>wp_slash( mgl1_resolve( $row['content'], $ids ) ), 'post_status'=>'publish' ), true );
  if ( is_wp_error( $result ) || ! $result ) { $errors++; wp_delete_post( $id, true ); unset( $ids[$slug] ); continue; }
  $published++;
 }
 if ( isset( $ids['home'] ) && get_post_meta( $ids['home'], '_mgl1_imported', true ) === '1' && get_post_status( $ids['home'] ) === 'publish' ) {
  update_option( 'show_on_front', 'page' ); update_option( 'page_on_front', $ids['home'] );
 }
 foreach ( array( 'header', 'footer' ) as $part ) {
  $existing = get_block_template( get_stylesheet() . '//' . $part, 'wp_template_part' );
  if ( $existing && ! empty( $existing->wp_id ) ) continue;
  $part_content = mgl1_resolve( file_get_contents( get_theme_file_path( 'parts/' . $part . '.html' ) ), $ids );
  $part_id = wp_insert_post( array( 'post_type'=>'wp_template_part', 'post_status'=>'publish', 'post_name'=>$part, 'post_title'=>ucfirst($part), 'post_content'=>wp_slash( $part_content ) ), true );
  if ( is_wp_error( $part_id ) || ! $part_id ) { $errors++; continue; }
  wp_set_object_terms( $part_id, get_stylesheet(), 'wp_theme' );
  wp_set_object_terms( $part_id, $part, 'wp_template_part_area' );
 }
 delete_transient( 'mgl1_import_lock' );
 wp_safe_redirect( add_query_arg( array( 'page'=>'mgl1-setup','imported'=>$published,'skipped'=>$skipped,'errors'=>$errors ), admin_url( 'themes.php' ) ) ); exit;
}
