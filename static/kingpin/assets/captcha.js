function callback(parent) {

	// add specific class
	parent.classList.add('geocaptcha');

	// add a title
	let title = document.createElement('p');
	title.classList.add('title');
	title.innerText = 'Pivotez pour reconstituer la carte';
	parent.appendChild(title);

	// add captcha box
	let captcha = document.createElement('div');
	captcha.classList.add('captcha');
	parent.appendChild(captcha);

	// add layers
	let layer1 = document.createElement('div');
	layer1.classList.add('layer', 'layer--base');
	captcha.appendChild(layer1);

	let layer2 = document.createElement('div');
	layer2.classList.add('layer', 'layer--stacked');
	let cropped = document.createElement('div');
	cropped.classList.add('cropped');
	layer2.appendChild(cropped);
	captcha.appendChild(layer2);

	// add images
	let image = new Image();
	image.src = 'http://localhost:3000/kingpin/assets/sprite.png';
	image.onload = () => {
		// clone image
		let image2 = image.cloneNode();

		// remove drag event
		[image, image2].forEach((img) => {
			img.addEventListener('dragstart', (e) => {
				e.preventDefault();
			});
		})
		
		// add images
		layer1.appendChild(image);
		cropped.appendChild(image2);
	};

	// add grab
	let grab = document.createElement('div');
	grab.classList.add('grab');
	layer2.appendChild(grab);

	// events
	captcha.addEventListener('pointerdown', down);
	captcha.addEventListener('pointerup', up);

	let startAngle = 0;
	let angle = 0;
	let bboxCenter = {};

	function down(evt) {
		let bbox = captcha.getBoundingClientRect();
		bboxCenter = {
			x: bbox.left + (bbox.width / 2),
			y: bbox.top + (bbox.height / 2),
		};
		captcha.addEventListener('pointermove', move);
		startAngle = (getAngle() - angle + 720) % 360;
	}
	function move(evt) {
		angle = (getAngle() - startAngle + 720) % 360;
		layer2.style.transform = 'rotate(' + angle + 'deg)';
	}
	function up (evt) {
		captcha.removeEventListener('pointermove', move);
	}
	function getAngle() {
		return (Math.atan2(bboxCenter.y - event.clientY, bboxCenter.x - event.clientX) * 180 / Math.PI);
	}

	// add button
	let button = document.createElement('button');
	button.classList.add('button');
	button.setAttribute('role', 'button');

	let buttonText = document.createElement('text');
	buttonText.classList.add('button-text');
	buttonText.innerText = 'Validez le captcha';
	button.appendChild(buttonText);

	let buttonSpinner = document.createElement('span');
	buttonSpinner.classList.add('button-spinner', 'visually-hidden');
	buttonSpinner.setAttribute('role', 'status');
	button.appendChild(buttonSpinner);

	let buttonContainer = document.createElement('div');
	buttonContainer.classList.add('button-container');
	buttonContainer.appendChild(button);
	parent.appendChild(buttonContainer);

	// add response to form
	let response = document.createElement('input');
	response.type = 'text';
	response.name = 'geocaptcha-response';
	response.hidden = true;
	parent.appendChild(response);

	// click
	button.addEventListener('click', validateCaptcha);

	function validateCaptcha() {
		// add loader
		button.disabled = true;
		buttonText.classList.add('visually-hidden');
		buttonSpinner.classList.remove('visually-hidden');

		setTimeout(() => {
			// tmp
			alert('Sending angle: ' + angle);

			// set token
			response.value = 'aaaaabbbbbccccc'; // token

			// remove loader
			button.disabled = false;
			buttonText.classList.remove('visually-hidden');
			buttonSpinner.classList.add('visually-hidden');
		}, 100);
	}
}
