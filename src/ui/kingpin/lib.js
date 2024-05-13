import { API_ENDPOINT } from 'env';

let script = document.createElement('script');
script.src = `${API_ENDPOINT}/kingpin/assets/captcha.js`;
document.head.appendChild(script);
