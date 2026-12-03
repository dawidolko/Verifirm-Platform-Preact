/*
 * Browser entry: hydrates the prerendered page for the current path.
 */
import { hydrate, render } from 'preact';
import { App } from './App';
import { localeFromPath, parsePath } from './lib/routes';
import './styles/fonts.css';
import './styles/base.css';

const root = document.getElementById('app');
if (root) {
  const route = parsePath(window.location.pathname);
  const locale = route?.locale ?? localeFromPath(window.location.pathname);
  const tree = <App locale={locale} page={route?.id ?? 'not-found'} />;
  if (root.hasChildNodes()) hydrate(tree, root);
  else render(tree, root);
}
