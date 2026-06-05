import fs from 'fs';
import path from 'path';
import chokidar from 'chokidar';
import * as esbuild from 'esbuild';
import process from 'process';
import 'dotenv/config';

// modified "esbuild-css-as-string" plugin
const cssAsStringPlugin = {
  name: 'esbuild-css-as-string',
  setup(build) {
    build.onResolve({ filter: /\.css$/ }, (args) => {
      return {
        path: path.resolve(args.resolveDir, args.path),
        namespace: 'esbuild-css-as-string',
      };
    });
    build.onLoad({ filter: /.*/, namespace: 'esbuild-css-as-string' }, (args) => {
      let initialOptions = build.initialOptions;
      let opts = {
        entryPoints: [args.path],
        bundle: initialOptions.bundle || null,
        minify: initialOptions.minify || null,
        target: initialOptions.target || [],
        write: false,
      };

      return build.esbuild.build(opts).then((result) => {
        return {
          contents: `export default ${JSON.stringify(result.outputFiles[0].text)}`,
          loader: 'js',
        };
      });
    });
  },
};

// API URLs

const API_ENDPOINT = process.env.API_ENDPOINT == undefined ? '$API_ENDPOINT' : process.env.API_ENDPOINT;
const CYPRESS_SHADOW_DOM =
  process.env.CYPRESS_SHADOW_DOM == undefined ? '$CYPRESS_SHADOW_DOM' : process.env.CYPRESS_SHADOW_DOM;

// build options
let opts = {
  bundle: true,
  minify: true,
  target: ['chrome58', 'firefox57', 'safari11', 'edge16'],
  outdir: './static',
  define: {
    API_ENDPOINT: JSON.stringify(API_ENDPOINT),
    CYPRESS_SHADOW_DOM: JSON.stringify(CYPRESS_SHADOW_DOM),
  },
};

let libOpts = {
  ...opts,
  entryPoints: ['./src/ui/lib/lib.js', './src/ui/lib/captcha.js', './src/ui/lib/captcha-polyfill.js'],
  plugins: [cssAsStringPlugin],
  logLevel: 'info',
};

// first, clean static
fs.rmSync('./static', { recursive: true, force: true });

// build or watch
if (process.argv[2] && process.argv[2] === '--watch') {
  // lib
  libOpts.sourcemap = true;
  let ctxLib = await esbuild.context(libOpts);
  await ctxLib.watch();

  // specific for css files for lib
  chokidar
    .watch('./src/ui/lib', {
      ignored: (path, stats) => stats?.isFile() && !path.endsWith('.css'),
    })
    .on('change', () => {
      esbuild.build(libOpts);
    });
}
else {
  await esbuild.build(libOpts);
}
