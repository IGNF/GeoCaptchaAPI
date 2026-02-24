import GeoCaptcha from './GeoCaptcha.js';
import dialogPolyfill from 'dialog-polyfill';
import css from './captcha-polyfill.css';

new GeoCaptcha(css, dialogPolyfill);
