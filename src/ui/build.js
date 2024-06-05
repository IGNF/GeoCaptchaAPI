import path from 'path';
import chokidar from 'chokidar';
import process from 'process';
import * as esbuild from 'esbuild';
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

let opts = {
  entryPoints: ['./src/ui/lib/lib.js', './src/ui/lib/captcha.js'],
  bundle: true,
  minify: true,
  target: ['chrome58', 'firefox57', 'safari11', 'edge16'],
  outdir: './static',
  plugins: [cssAsStringPlugin],
  define: {
    API_ENDPOINT: JSON.stringify(process.env.API_ENDPOINT),
    API_BASE_URL: JSON.stringify(process.env.API_BASE_URL),
  },
};

// build or watch
if (process.argv[2] && process.argv[2] === '--watch') {
  opts.sourcemap = true;
  let ctx = await esbuild.context(opts);
  await ctx.watch();

  // specific for css files
  chokidar.watch('./src/ui/**/*.css').on('change', () => {
    esbuild.build(opts);
  });
}
else {
  await esbuild.build(opts);
}
