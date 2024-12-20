import fs from 'fs';
import path from 'path';
import chokidar from 'chokidar';
import * as esbuild from 'esbuild';
import process from 'process';
import 'dotenv/config';
import htmlPlugin from '@chialab/esbuild-plugin-html';
import cssImportPlugin from '@chialab/esbuild-plugin-css-import';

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
    build.onLoad(
      { filter: /.*/, namespace: 'esbuild-css-as-string' },
      (args) => {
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
      },
    );
  },
};

// API URLs
// eslint-disable-next-line prettier/prettier
const API_ENDPOINT = process.env.API_ENDPOINT == undefined ? '$API_ENDPOINT' : process.env.API_ENDPOINT;
// eslint-disable-next-line prettier/prettier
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
  entryPoints: ['./src/ui/demo/index.html'],
  entryNames: 'index', // html file
  chunkNames: 'assets/[name]', // js, css files
  assetNames: 'assets/[name]', // other files (imgs, etc.)
  loader: { '.png': 'file' },
  plugins: [
    cssImportPlugin(),
    htmlPlugin({
      /*
      extensions: ['.ejs'],
      preprocess(html) {
        return ejs.render(html, {
          libUrl: `${process.env.API_ENDPOINT}${process.env.API_BASE_URL}/lib.js`,
        });
      },
      */
      minifyOptions: {
        collapseWhitespace: 'aggressive',
      },
    }),
  ],
};

// first, clean static
fs.rmSync('./static', { recursive: true, force: true });

// build or watch
if (process.argv[2] && process.argv[2] === '--watch') {
  // lib
  libOpts.sourcemap = true;
  let ctxLib = await esbuild.context(libOpts);
  await ctxLib.watch();

  // demo
  let ctxDemo = await esbuild.context(demoOpts);
  await ctxDemo.watch();

  // specific for css files for lib
  chokidar.watch('./src/ui/lib/**/*.css').on('change', () => {
    esbuild.build(libOpts);
  });
}
else {
  await esbuild.build(libOpts);
  await esbuild.build(demoOpts);
}
