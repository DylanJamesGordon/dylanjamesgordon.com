const GLOW_FRAME_MS = 125;
const EMAIL_LABEL_MS = 2000;
const SLIDE_FADE_MS = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--slide-fade'));

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const desktop = window.matchMedia('(min-width: 1024px)');
const phone = window.matchMedia('(max-width: 767px)');

// Modified clicks keep the browser's default, like opening a new tab.
function isPlainClick(event) {
    return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}

// Browsers can refuse to autoplay; the poster stays up when they do.
function play(video) {
    video.play().catch(() => {});
}

function initResume(dialog) {
    const trigger = document.querySelector('.nav__resume');
    const frame = dialog.querySelector('iframe');

    trigger.addEventListener('click', (event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();

        if (phone.matches) {
            window.open(trigger.href, '_blank', 'noopener');
            return;
        }
        dialog.showModal();
        // Unlike setting src, replace() adds no entry to the Back button's history.
        frame.contentWindow.location.replace(trigger.href);
    });

    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
    });
    // Safari doesn't focus links on click, so the dialog can't restore focus there.
    dialog.addEventListener('close', () => trigger.focus({ preventScroll: true }));
}

function initCarousel(carousel) {
    const tablist = carousel.querySelector('.carousel__tabs');
    const arrows = carousel.querySelector('.carousel__arrows');
    const tabs = [...carousel.querySelectorAll('.carousel__tab')];
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    const videos = panels.map((panel) => panel.querySelector('video'));
    let current = 0;
    let inView = true;

    function show(index) {
        current = index;
        tabs.forEach((tab, i) => {
            const selected = i === index;
            tab.setAttribute('aria-selected', selected);
            tab.tabIndex = selected ? 0 : -1;
            panels[i].hidden = !selected;
        });
    }

    async function pauseAfterFade(index) {
        const panel = panels[index];
        await Promise.allSettled(panel.getAnimations().map((fade) => fade.finished));
        // The slide may have been selected again during the fade.
        if (panel.hidden && !panel.getAnimations().length) videos[index].pause();
    }

    function select(index) {
        const previous = current;
        const next = (index + tabs.length) % tabs.length;
        if (next === previous) return;

        // Added on the first switch so nothing fades on page load.
        carousel.classList.add('carousel--fade');
        show(next);

        if (!reducedMotion.matches) {
            // Stacked slides differ in height, so only the incoming one fades.
            if (!desktop.matches) {
                panels[next].animate({ opacity: [0, 1] }, { duration: SLIDE_FADE_MS, easing: 'ease-out' });
            }
            videos[next].currentTime = 0;
            if (inView) play(videos[next]);
        }
        pauseAfterFade(previous);
    }

    panels.forEach((panel, i) => {
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tabs[i].id);
        panel.tabIndex = 0;
    });

    tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)));

    tablist.addEventListener('keydown', (event) => {
        const targets = {
            ArrowLeft: current - 1,
            ArrowRight: current + 1,
            Home: 0,
            End: tabs.length - 1,
        };
        if (!(event.key in targets)) return;
        event.preventDefault();
        select(targets[event.key]);
        tabs[current].focus();
    });

    arrows.addEventListener('click', (event) => {
        const arrow = event.target.closest('.carousel__arrow');
        if (arrow) select(current + Number(arrow.dataset.step));
    });

    carousel.querySelector('.carousel__bar').hidden = false;
    show(0);

    new IntersectionObserver((entries) => {
        inView = entries.at(-1).isIntersecting;
        if (!inView) videos[current].pause();
        else if (!reducedMotion.matches) play(videos[current]);
    }).observe(carousel);
}

function initTrailer(trailer) {
    // Some browsers ignore media on video sources and take the first one.
    function correctSource() {
        const wanted = [...trailer.querySelectorAll('source')]
            .find((source) => window.matchMedia(source.media).matches);
        if (wanted && trailer.currentSrc !== wanted.src) trailer.src = wanted.src;
    }

    if (trailer.currentSrc) correctSource();
    else trailer.addEventListener('loadedmetadata', correctSource, { once: true });

    new IntersectionObserver((entries) => {
        if (!entries.at(-1).isIntersecting) trailer.pause();
        else if (!reducedMotion.matches) play(trailer);
    }).observe(trailer);
}

function initGlow(canvas, trailer) {
    const context = canvas.getContext('2d');
    let timer;

    function draw(source) {
        context.drawImage(source, 0, 0, canvas.width, canvas.height);
    }

    function stop() {
        clearInterval(timer);
    }

    function tick() {
        // load() can pause the trailer without a pause event.
        if (trailer.paused) stop();
        else if (!document.hidden && trailer.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) draw(trailer);
    }

    function update() {
        stop();
        if (!desktop.matches) return;

        if (reducedMotion.matches) {
            const poster = new Image();
            poster.onload = () => {
                if (reducedMotion.matches) draw(poster);
            };
            poster.src = trailer.poster;
        } else if (!trailer.paused) {
            timer = setInterval(tick, GLOW_FRAME_MS);
            tick();
        }
    }

    trailer.addEventListener('playing', update);
    trailer.addEventListener('pause', stop);
    reducedMotion.addEventListener('change', update);
    desktop.addEventListener('change', update);
    update();
}

function initReducedMotion() {
    const videos = document.querySelectorAll('video');

    function apply() {
        videos.forEach((video) => {
            video.autoplay = !reducedMotion.matches && !video.closest('[hidden]');
            // load() brings the poster back, but it would also start the download
            // of a preload="none" video that hasn't played yet.
            const untouched = video.preload === 'none' && video.paused && !video.readyState;
            if (video.autoplay || !untouched) video.load();
        });
    }

    if (reducedMotion.matches) apply();
    reducedMotion.addEventListener('change', apply);
}

function initEmailCopy(link) {
    // In place before the click, since screen readers only announce changes to a
    // live region that already exists.
    const label = document.createElement('span');
    label.className = 'email-copied';
    label.setAttribute('aria-live', 'polite');
    link.after(label);
    let timer;

    link.addEventListener('click', async (event) => {
        if (!isPlainClick(event)) return;
        try {
            await navigator.clipboard.writeText(link.href.replace('mailto:', ''));
        } catch {
            return;
        }
        label.textContent = 'Email copied';
        clearTimeout(timer);
        timer = setTimeout(() => { label.textContent = ''; }, EMAIL_LABEL_MS);
    });
}

initResume(document.querySelector('.resume-overlay'));

// The 404 page has no carousel or trailer.
const carousel = document.querySelector('.carousel');
const trailer = document.querySelector('.trailer__video');
if (carousel) initCarousel(carousel);
if (trailer) {
    initTrailer(trailer);
    initGlow(document.querySelector('.trailer__glow'), trailer);
}
initReducedMotion();

if (navigator.clipboard) initEmailCopy(document.querySelector('.footer__links a[href^="mailto:"]'));
