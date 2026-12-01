/*
 * Preact application bootstrap for Verifirm.
 */
import { render } from 'preact';
import { App } from './App';
import './styles/base.css';

const root = document.getElementById('app');
if (root) {
  render(<App />, root);
}
