'use strict';

function initCaptcha(id) {
	let captcha = document.getElementById(id);

	function cb () {
		callback(captcha);
	}

	load('captcha', 'css');
	load('captcha', 'js', cb);
}

function load(filename, type, cb) {
	let url = 'http://localhost:3000/kingpin/assets/' + filename + '.' + type;

	if (type === 'css') {
		let link = document.createElement('link');
		link.rel = 'stylesheet';
		link.href = url;
		document.head.appendChild(link);
	}
	if (type === 'js') {
		let script = document.createElement('script');
		script.src = url;
		document.head.appendChild(script);

		script.onload = cb;
	}
}
