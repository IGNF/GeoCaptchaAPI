import process from 'process';
import * as esbuild from 'esbuild';
import envFilePlugin from 'esbuild-envfile-plugin';

let opts = {
  entryPoints: [
    './src/ui/kingpin/lib.js',
    './src/ui/kingpin/assets/captcha.js',
    './src/ui/kingpin/assets/captcha.css',
  ],
  bundle: true,
  minify: true,
  target: ['chrome58', 'firefox57', 'safari11', 'edge16'],
  outdir: './static/kingpin',
  plugins: [envFilePlugin],
};

// build or watch
if (process.argv[2] && process.argv[2] === '--watch') {
  let ctx = await esbuild.context(opts);
  await ctx.watch();
}
else {
  await esbuild.build(opts);
}
