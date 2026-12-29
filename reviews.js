(() => {
    const stage = document.querySelector('.review-stage');
    const cards = [...stage.querySelectorAll('.review-item')];
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const REST = 2.5;  // seconds a review stays in the middle
    const GLIDE = 1.8; // seconds it takes to move to the next one
    const n = cards.length;
    let pos = 0;      // which card is in focus (can be between two cards)
    let move = null;  // the glide in progress
    let waited = 0;
    let hovered = false;
    let last;

    function fitReviewText() {
        cards.forEach(card => {
            const paragraph = card.querySelector('p');
            const baseFont = parseFloat(getComputedStyle(paragraph)
                .getPropertyValue('--review-base-font')) || 18;
            let fontSize = baseFont;
            paragraph.style.fontSize = `${fontSize}px`;

            while (paragraph.scrollHeight > paragraph.clientHeight && fontSize > 10) {
                fontSize -= .5;
                paragraph.style.fontSize = `${fontSize}px`;
            }
        });
    }

    // signed distance from the focus, wrapped to -n/2 ... n/2
    const offset = i => ((((i - pos + n / 2) % n) + n) % n) - n / 2;

    function draw() {
        cards.forEach((card, i) => {
            const d = offset(i);
            const a = Math.abs(d);
            card.style.setProperty('--d', d);
            card.style.setProperty('--a', a);
            card.style.zIndex = Math.round(100 - a * 10);
            // fade at the far ends, so the jump to the other side is invisible
            card.style.opacity = Math.min(1, (n / 2 - a) * 2);
            card.setAttribute('aria-hidden', a > 0.5);
        });
    }

    const ease = t => (1 - Math.cos(Math.PI * t)) / 2; // soft start and stop

    function glideBy(dist, auto) {
        // always land exactly on a card, even if clicked mid-glide
        const to = Math.round(pos + dist);
        move = { from: pos, dist: to - pos, t: 0, auto };
        waited = 0;
    }

    function frame(now) {
        const dt = Math.min((now - (last ?? now)) / 1000, 0.1);
        last = now;

        const paused = hovered || calm.matches;
        if (move) {
            // hovering freezes automatic glides, but not ones you asked for
            if (!(move.auto && hovered)) {
                move.t = calm.matches ? 1 : Math.min(1, move.t + dt / GLIDE);
                pos = move.from + move.dist * ease(move.t);
                if (move.t === 1) move = null;
            }
        } else if (!paused) {
            waited += dt;
            if (waited >= REST) glideBy(-1, true); // cards travel to the right
        }

        draw();
        requestAnimationFrame(frame);
    }

    cards.forEach((card, i) => card.addEventListener('click', () => { glideBy(offset(i), false); }));
    stage.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hovered = true; });
    stage.addEventListener('pointerleave', () => { hovered = false; });
    stage.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') glideBy(1, false);
        if (e.key === 'ArrowLeft') glideBy(-1, false);
    });

    draw();
    fitReviewText();
    window.addEventListener('resize', fitReviewText);
    requestAnimationFrame(frame);
})();
