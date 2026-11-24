'use strict';

const { buildSync } = require('esbuild');

buildSync({
  entryPoints: ['client/account.js', 'client/workspace.js', 'client/founder.js'],
  bundle: true,
  format: 'esm',
  splitting: true,
  external: ['/app.js'],
  outdir: 'dist/generated'
});
