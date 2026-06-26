import GeoCaptcha from './GeoCaptcha.js';
import polyfill from 'dialog-polyfill';
import css from './captcha-dsfr-polyfill.css';

let dsfr = true;

new GeoCaptcha({ css, polyfill, dsfr });
