import process from 'process';
import * as esbuild from 'esbuild';
import envFilePlugin from 'esbuild-envfile-plugin';

let opts = {
  entryPoints: [
    './src/ui/lib/lib.js',
    './src/ui/lib/captcha.js',
    './src/ui/lib/captcha.css',
  ],
  bundle: true,
  minify: true,
  target: ['chrome58', 'firefox57', 'safari11', 'edge16'],
  outdir: './static',
  plugins: [envFilePlugin],
};

// build or watch
if (process.argv[2] && process.argv[2] === '--watch') {
  opts.sourcemap = true;
  let ctx = await esbuild.context(opts);
  await ctx.watch();
}
else {
  await esbuild.build(opts);
}
