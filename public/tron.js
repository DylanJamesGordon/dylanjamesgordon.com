// Self-playing light cycle game in the homepage hero. Decoration only.
(function () {
    "use strict";

    var canvas = document.querySelector(".tron");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");

    var CELL = 6;          // px per grid cell
    var STEP_MS = 45;      // one move every 45ms
    var LOOK_AHEAD = 20;   // cells scanned when choosing a direction
    var EDGE_MARGIN = 4;   // start at least this many cells from the edges
    var COLORS = ["#0A3CFF", "#FF2A2A", "#22E05A", "#FFD60A"];
    var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // up, right, down, left

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    var width = 0, height = 0;      // canvas size in CSS px
    var cols = 0, rows = 0;         // grid size in cells
    var offX = 0, offY = 0;         // centers the grid in the canvas
    var grid = null;                // 1 = trail, 0 = open
    var cycles = [];
    var roundOver = false;
    var restartLeft = 0;            // ms until the next round, once over

    var inView = false, running = false, rafId = 0, lastTime = 0, acc = 0;

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }

    function randInt(min, max) { // inclusive
        return Math.floor(rand(min, max + 1));
    }

    function isOpen(x, y) {
        return x >= 0 && y >= 0 && x < cols && y < rows && !grid[y * cols + x];
    }

    // Open cells in a straight line from (x, y) in direction d, up to LOOK_AHEAD.
    function openSpace(x, y, d) {
        var n = 0;
        for (var i = 1; i <= LOOK_AHEAD; i++) {
            if (!isOpen(x + DIRS[d][0] * i, y + DIRS[d][1] * i)) break;
            n++;
        }
        return n;
    }

    function newRound() {
        grid = new Uint8Array(cols * rows);
        cycles = [];
        roundOver = false;
        restartLeft = 0;
        var taken = {};
        COLORS.forEach(function (color) {
            var x, y;
            do {
                x = randInt(EDGE_MARGIN, cols - 1 - EDGE_MARGIN);
                y = randInt(EDGE_MARGIN, rows - 1 - EDGE_MARGIN);
            } while (taken[x + "," + y]);
            taken[x + "," + y] = true;
            grid[y * cols + x] = 1;
            cycles.push({
                color: color,
                x: x,
                y: y,
                dir: randInt(0, 3),
                turnRate: rand(0.02, 0.08),
                trail: [[x, y]],
                alive: true
            });
        });
    }

    function step() {
        var live = cycles.filter(function (c) { return c.alive; });

        // Choose each live cycle's direction: straight, unless blocked soon or a random turn.
        live.forEach(function (c) {
            if (openSpace(c.x, c.y, c.dir) < 3 || Math.random() < c.turnRate) {
                var options = [c.dir, (c.dir + 3) % 4, (c.dir + 1) % 4]; // straight, left, right; never reverse
                var best = c.dir, bestScore = -1;
                options.forEach(function (d) {
                    var score = openSpace(c.x, c.y, d) + rand(0, 3);
                    if (score > bestScore) { bestScore = score; best = d; }
                });
                c.dir = best;
            }
            c.nx = c.x + DIRS[c.dir][0];
            c.ny = c.y + DIRS[c.dir][1];
        });

        // Deaths: walls and trails, then two cycles moving into the same cell.
        live.forEach(function (c) {
            c.dies = !isOpen(c.nx, c.ny);
        });
        live.forEach(function (a, i) {
            live.forEach(function (b, j) {
                if (i !== j && a.nx === b.nx && a.ny === b.ny) a.dies = true;
            });
        });

        live.forEach(function (c) {
            if (c.dies) {
                c.alive = false;
                return;
            }
            c.x = c.nx;
            c.y = c.ny;
            grid[c.y * cols + c.x] = 1;
            c.trail.push([c.x, c.y]);
        });

        if (!roundOver && cycles.filter(function (c) { return c.alive; }).length <= 1) {
            roundOver = true;
            restartLeft = rand(2200, 3700);
        }
    }

    // A survivor keeps driving during the wait between rounds.
    function tick() {
        if (roundOver) {
            restartLeft -= STEP_MS;
            if (restartLeft <= 0) {
                newRound();
                return;
            }
        }
        step();
    }

    function center(v, off) {
        return off + v * CELL + CELL / 2;
    }

    function drawTrail(c) {
        if (c.trail.length < 2) return;
        ctx.beginPath();
        c.trail.forEach(function (p, i) {
            var px = center(p[0], offX), py = center(p[1], offY);
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);
        ctx.lineWidth = 2;

        // Dead trails first, faded, so live trails draw over them.
        cycles.forEach(function (c) {
            if (c.alive) return;
            ctx.globalAlpha = 0.28;
            ctx.strokeStyle = c.color;
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 4;
            drawTrail(c);
        });
        ctx.globalAlpha = 1;
        cycles.forEach(function (c) {
            if (!c.alive) return;
            ctx.strokeStyle = c.color;
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 12;
            drawTrail(c);
        });

        // Heads: white squares glowing in the cycle's color.
        ctx.fillStyle = "#FFFFFF";
        cycles.forEach(function (c) {
            if (!c.alive) return;
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 16;
            ctx.fillRect(center(c.x, offX) - 2, center(c.y, offY) - 2, 4, 4);
        });
        ctx.shadowBlur = 0;
    }

    function frame(t) {
        if (!running) return;
        if (!lastTime) lastTime = t;
        acc += Math.min(t - lastTime, 250); // don't fast-forward after a long stall
        lastTime = t;
        var stepped = false;
        while (acc >= STEP_MS) {
            acc -= STEP_MS;
            tick();
            stepped = true;
        }
        if (stepped) draw();
        rafId = requestAnimationFrame(frame);
    }

    function start() {
        if (running) return;
        running = true;
        lastTime = 0;
        acc = 0;
        rafId = requestAnimationFrame(frame);
    }

    function stop() {
        running = false;
        cancelAnimationFrame(rafId);
    }

    // Animate only while visible on screen, in a visible tab, without reduced motion.
    function updateRunning() {
        if (inView && !document.hidden && cols > 0 && !reduceMotion.matches) start();
        else stop();
    }

    // Reduced motion: play one whole round off screen and show its last frame.
    function playRoundInstantly() {
        var guard = cols * rows * 2;
        while (!roundOver && guard-- > 0) step();
        draw();
    }

    function resize() {
        stop();
        var rect = canvas.getBoundingClientRect();
        width = rect.width;
        height = rect.height;
        var minCells = EDGE_MARGIN * 2 + 2; // room for four distinct start cells
        if (Math.floor(width / CELL) < minCells || Math.floor(height / CELL) < minCells) {
            cols = rows = 0; // hidden or too small
            return;
        }
        var dpr = window.devicePixelRatio || 1;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cols = Math.floor(width / CELL);
        rows = Math.floor(height / CELL);
        // Whole-pixel offsets keep the 2px lines sharp.
        offX = Math.floor((width - cols * CELL) / 2);
        offY = Math.floor((height - rows * CELL) / 2);

        newRound();
        if (reduceMotion.matches) {
            playRoundInstantly();
        } else {
            draw();
            updateRunning();
        }
    }

    new ResizeObserver(resize).observe(canvas);

    new IntersectionObserver(function (entries) {
        inView = entries[entries.length - 1].isIntersecting;
        updateRunning();
    }).observe(canvas);

    document.addEventListener("visibilitychange", updateRunning);
    reduceMotion.addEventListener("change", resize);
})();
