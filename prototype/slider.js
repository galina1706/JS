// Налаштування за замовчуванням
const defaultConfig = {
	interval: 3000,        // інтервал автоперегортання, мс
	autoplay: true,        // запускати автоматично
	showArrows: true,      // показувати стрілки
	showIndicators: true,  // показувати крапки
	showPauseButton: true, // показувати кнопку паузи
	keyboard: true,        // керування з клавіатури
	swipeThreshold: 50     // мінімальна довжина свайпу, px
};

// ---------- Базовий слайдер ----------

const slider = {
	init(selector, config) {
		this.root = document.querySelector(selector);
		this.slides = this.root.querySelectorAll('.slide');
		this.config = {...defaultConfig, ...config};
		this.current = 0;
		this.timerId = null;
		this.isPlaying = this.config.autoplay;

		this.root.classList.add('slider');
		this.root.tabIndex = 0;

		this.createTrack();
		if (this.config.showArrows) this.createArrows();
		this.createControls();
		if (this.config.keyboard) this.addKeyboard();

		this.goTo(0);
		this.restart();
	},

	// Складаємо всі слайди в одну стрічку
	createTrack() {
		this.track = document.createElement('div');
		this.track.className = 'slider__track';
		this.track.append(...this.slides);
		this.root.append(this.track);
	},

	createButton(className, text, label, parent) {
		const button = document.createElement('button');
		button.type = 'button';
		button.className = className;
		button.textContent = text;
		button.setAttribute('aria-label', label);
		parent.append(button);
		return button;
	},

	createArrows() {
		const prevBtn = this.createButton('slider__btn slider__btn--prev', '❮', 'Попередній', this.root);
		const nextBtn = this.createButton('slider__btn slider__btn--next', '❯', 'Наступний', this.root);

		prevBtn.addEventListener('click', () => {
			this.prev();
			this.restart();
		});
		nextBtn.addEventListener('click', () => {
			this.next();
			this.restart();
		});
	},

	// Нижня панель: крапки та кнопка паузи
	createControls() {
		const controls = document.createElement('div');
		controls.className = 'slider__controls';
		this.root.append(controls);

		if (this.config.showIndicators) this.createDots(controls);
		if (this.config.showPauseButton) this.createPauseButton(controls);
	},

	createDots(controls) {
		const dotsBox = document.createElement('div');
		dotsBox.className = 'slider__dots';
		controls.append(dotsBox);

		this.slides.forEach((slide, i) => {
			const dot = this.createButton('slider__dot', '', 'Слайд ' + (i + 1), dotsBox);
			dot.addEventListener('click', () => {
				this.goTo(i);
				this.restart();
			});
		});
	},

	createPauseButton(controls) {
		this.pauseBtn = this.createButton('slider__pause', '', '', controls);
		this.pauseBtn.addEventListener('click', () => this.togglePlay());
		this.updatePauseButton();
	},

	updatePauseButton() {
		if (!this.pauseBtn) return;
		this.pauseBtn.textContent = this.isPlaying ? '❚❚' : '▶';
		this.pauseBtn.setAttribute('aria-label', this.isPlaying ? 'Пауза' : 'Відтворити');
	},

	addKeyboard() {
		document.addEventListener('keydown', (e) => {
			const tag = e.target.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA') return;

			if (e.key === 'ArrowRight') {
				this.next();
				this.restart();
			}
			if (e.key === 'ArrowLeft') {
				this.prev();
				this.restart();
			}
			// На кнопці пробіл і так спрацьовує як клік
			if (e.key === ' ' && tag !== 'BUTTON') {
				e.preventDefault();
				this.togglePlay();
			}
		});
	},

	goTo(index) {
		// Після останнього слайда йде перший, і навпаки
		if (index >= this.slides.length) index = 0;
		if (index < 0) index = this.slides.length - 1;

		this.current = index;
		this.track.style.transform = `translateX(-${index * 100}%)`;

		this.root.querySelectorAll('.slider__dot').forEach((dot, i) => {
			dot.classList.toggle('active', i === index);
		});
	},

	next() {
		this.goTo(this.current + 1);
	},

	prev() {
		this.goTo(this.current - 1);
	},

	play() {
		this.stop();
		this.timerId = setInterval(() => this.next(), this.config.interval);
	},

	stop() {
		clearInterval(this.timerId);
	},

	// Запускаємо таймер заново, якщо слайдер не на паузі
	restart() {
		if (this.isPlaying) this.play();
	},

	togglePlay() {
		this.isPlaying = !this.isPlaying;
		this.updatePauseButton();

		if (this.isPlaying) {
			this.play();
		} else {
			this.stop();
		}
	}
};

// ---------- Слайдер зі свайпом ----------

const swipeSlider = {
	__proto__: slider, // наслідуємо методи slider

	init(selector, config) {
		super.init(selector, config); // викликаємо init з slider
		this.addSwipe();
	},

	addSwipe() {
		this.startX = 0;
		this.deltaX = 0;
		this.isDragging = false;

		// Pointer-події працюють і для миші, і для пальця
		this.root.addEventListener('pointerdown', (e) => this.startDrag(e));
		this.root.addEventListener('pointermove', (e) => this.moveDrag(e));
		this.root.addEventListener('pointerup', () => this.endDrag());
		this.root.addEventListener('pointercancel', () => this.endDrag());
		this.root.addEventListener('dragstart', (e) => e.preventDefault());
	},

	startDrag(e) {
		if (e.target.closest('button')) return; // клік по кнопці - не свайп
		if (e.button !== 0) return;             // тільки ліва кнопка миші

		this.isDragging = true;
		this.startX = e.clientX;
		this.deltaX = 0;
		this.root.classList.add('dragging');
		this.root.setPointerCapture(e.pointerId);
		this.stop();
	},

	moveDrag(e) {
		if (!this.isDragging) return;

		this.deltaX = e.clientX - this.startX;
		const offset = -this.current * this.root.offsetWidth + this.deltaX;
		this.track.style.transform = `translateX(${offset}px)`;
	},

	endDrag() {
		if (!this.isDragging) return;

		this.isDragging = false;
		this.root.classList.remove('dragging');

		if (this.deltaX < -this.config.swipeThreshold) {
			this.next();
		} else if (this.deltaX > this.config.swipeThreshold) {
			this.prev();
		} else {
			this.goTo(this.current); // свайп закороткий - повертаємо слайд на місце
		}

		this.restart();
	}
};
