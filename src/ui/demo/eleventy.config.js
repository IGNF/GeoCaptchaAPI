import { EleventyHtmlBasePlugin } from '@11ty/eleventy';
import htmlmin from 'html-minifier-terser';
import markdownIt from 'markdown-it';
import markdownItAnchor from 'markdown-it-anchor';
import string from 'string';

export default async function (eleventyConfig) {
  // plugins
  // htmlbase: use pathprefix to rewrite links
  eleventyConfig.addPlugin(EleventyHtmlBasePlugin);

  // transforms
  // minify html (css/js already minified by esbuild)
  eleventyConfig.addTransform('htmlmin', function (content) {
    if ((this.page.outputPath || '').endsWith('.html')) {
      let minified = htmlmin.minify(content, {
        useShortDoctype: true,
        removeComments: true,
        collapseWhitespace: true,
      });

      return minified;
    }
    return content;
  });

  // library
  // add options to markdown files
  let markdownItOptions = {
    html: true,
  };

  let markdownItAnchorOptions = {
    permalink: markdownItAnchor.permalink.linkInsideHeader({
      symbol: `
        <span class="visually-hidden">Aller au titre</span>
        <span aria-hidden="true">#</span>
      `,
      placement: 'after',
    }),
    slugify: (s) => string(s).slugify().toString(),
  };

  let markdownLib = markdownIt(markdownItOptions).use(markdownItAnchor, markdownItAnchorOptions);

  eleventyConfig.setLibrary('md', markdownLib);

  // copy files
  eleventyConfig.addPassthroughCopy('./src/ui/demo/assets');

  // short codes
  eleventyConfig.addShortcode('year', () => `${new Date().getFullYear()}`);

  return {
    dir: {
      input: './src/ui/demo',
      output: './static',
    },
    pathPrefix: '/api/v1',
  };
}
