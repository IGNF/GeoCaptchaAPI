import GeoCaptcha from './GeoCaptcha.js';
import polyfill from 'dialog-polyfill';
import css from './captcha-polyfill.css';

new GeoCaptcha({ css, polyfill });
