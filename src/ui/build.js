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

const API_BASE_URL = process.env.API_BASE_URL == undefined ? '$API_BASE_URL' : process.env.API_BASE_URL;

const API_URL = `${API_ENDPOINT}${API_BASE_URL}`;
let API_STATIC_URL = API_URL;
if ('API_STATIC_ENDPOINT' in process.env) {
  API_STATIC_URL = `${process.env.API_STATIC_ENDPOINT}`;
}

// build options
let opts = {
  bundle: true,
  minify: true,
  target: ['chrome58', 'firefox57', 'safari11', 'edge16'],
  outdir: './static',
  define: {
    API_ENDPOINT: JSON.stringify(API_URL),
    API_STATIC_ENDPOINT: JSON.stringify(API_STATIC_URL),
  },
};

let libOpts = {
  ...opts,
  entryPoints: ['./src/ui/lib/lib.js', './src/ui/lib/captcha.js'],
  plugins: [cssAsStringPlugin],
};

let demoOpts = {
  ...opts,
  entryPoints: ['./src/ui/demo/app.js'],
};

// first, clean static
fs.rmSync('./static', { recursive: true, force: true });

// watch
if (process.argv[2] && process.argv[2] === '--watch') {
  // lib
  libOpts.sourcemap = true;
  let ctxLib = await esbuild.context(libOpts);
  await ctxLib.watch();

  // demo
  let ctxDemo = await esbuild.context(demoOpts);
  await ctxDemo.watch();

  // specific for css files for lib
  chokidar
    .watch('./src/ui/lib', {
      ignored: (path, stats) => stats?.isFile() && !path.endsWith('.css'), // ignore files that are not css
    })
    .on('change', (path) => {
      console.log(`esbuild: ${path} has been changed`);
      esbuild.build(libOpts);
    });
}
// or build
else {
  await esbuild.build(libOpts);
  await esbuild.build(demoOpts);
}
