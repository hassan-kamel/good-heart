/**
 * TypeScript / Node resolution fallback. Metro picks `sqlite.native.ts` or
 * `sqlite.web.ts` at bundle time; this default mirrors the web store so
 * `import('./sqlite')` typechecks without platform suffixes.
 */
export { openSqliteOutbox } from './sqlite.web';
