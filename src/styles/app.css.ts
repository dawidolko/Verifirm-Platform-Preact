/*
 * Vanilla Extract style definitions for Verifirm's trust-check document layout,
 * prominent verdict stamps (all clear, check this, stop), and responsive tables.
 */
import { style } from '@vanilla-extract/css';

export const container = style({
  width: '100%',
  maxWidth: '68rem',
  margin: '0 auto',
  padding: '0 1rem',
});

export const verdictStamp = style({
  borderRadius: '0.35rem',
  padding: '1.25rem 1.4rem',
  borderWidth: '2px',
  borderStyle: 'solid',
  marginBottom: '1.25rem',
});

export const verdictClear = style([
  verdictStamp,
  {
    background: 'var(--clear-bg)',
    borderColor: 'var(--clear-border)',
    color: 'var(--clear-ink)',
  },
]);

export const verdictCheck = style([
  verdictStamp,
  {
    background: 'var(--check-bg)',
    borderColor: 'var(--check-border)',
    color: 'var(--check-ink)',
  },
]);

export const verdictStop = style([
  verdictStamp,
  {
    background: 'var(--stop-bg)',
    borderColor: 'var(--stop-border)',
    color: 'var(--stop-ink)',
  },
]);

export const verdictIncomplete = style([
  verdictStamp,
  {
    background: 'var(--surface-alt)',
    borderColor: 'var(--border)',
    color: 'var(--ink)',
  },
]);
