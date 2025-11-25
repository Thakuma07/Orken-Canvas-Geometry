document.addEventListener("DOMContentLoaded", () => {
    gsap.registerPlugin(ScrollTrigger);

    // Smooth scroll init
    const lenis = new Lenis();
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    const stickySection = document.querySelector(".sticky");
    const stickyHeight = window.innerHeight * 5;

    const outlineCanvas = document.querySelector(".outline-layer");
    const fillCanvas = document.querySelector(".fill-layer");
    const outlineCtx = outlineCanvas.getContext("2d");
    const fillCtx = fillCanvas.getContext("2d");

    function setCanvasSize(canvas, ctx) {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        canvas.style.width = `${window.innerWidth}px`;
        canvas.style.height = `${window.innerHeight}px`;
        ctx.scale(dpr, dpr);
    }

    setCanvasSize(outlineCanvas, outlineCtx);
    setCanvasSize(fillCanvas, fillCtx);

    // Triangle settings
    const triangleSize = 150;
    const lineWidth = 1;
    const SCALE_THRESHOLD = 0.01;
    const triangleStates = new Map();
    let animationFrameId = null;
    let canvasXPosition = 0;

    // Draw triangle shape
    function drawTriangle(ctx, x, y, fillScale = 0, flipped = false) {
        const halfSize = triangleSize / 2;

        if (fillScale < SCALE_THRESHOLD) {
            ctx.beginPath();
            if (!flipped) {
                ctx.moveTo(x, y - halfSize);
                ctx.lineTo(x + halfSize, y + halfSize);
                ctx.lineTo(x - halfSize, y + halfSize);
            } else {
                ctx.moveTo(x, y + halfSize);
                ctx.lineTo(x + halfSize, y - halfSize);
                ctx.lineTo(x - halfSize, y - halfSize);
            }
            ctx.closePath();
            ctx.strokeStyle = "rgba(255, 255, 255, 0.075)";
            ctx.lineWidth = lineWidth;
            ctx.stroke();
        }

        if (fillScale >= SCALE_THRESHOLD) {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(fillScale, fillScale);
            ctx.translate(-x, -y);

            ctx.beginPath();
            if (!flipped) {
                ctx.moveTo(x, y - halfSize);
                ctx.lineTo(x + halfSize, y + halfSize);
                ctx.lineTo(x - halfSize, y + halfSize);
            } else {
                ctx.moveTo(x, y + halfSize);
                ctx.lineTo(x + halfSize, y - halfSize);
                ctx.lineTo(x - halfSize, y - halfSize);
            }
            ctx.closePath();

            ctx.fillStyle = "#ff6b00";
            ctx.strokeStyle = "#ff6b00";
            ctx.lineWidth = lineWidth;

            ctx.stroke();
            ctx.fill();
            ctx.restore();
        }
    }

    // Draw animated grid
    function drawGrid(scrollProgress = 0) {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);

        outlineCtx.clearRect(0, 0, outlineCanvas.width, outlineCanvas.height);
        fillCtx.clearRect(0, 0, fillCanvas.width, fillCanvas.height);

        const animationProgress =
            scrollProgress <= 0.65 ? 0 : (scrollProgress - 0.65) / 0.35;

        let needsUpdate = false;
        const animationSpeed = 0.15;

        // Draw outlines
        triangleStates.forEach((state) => {
            if (state.scale < 1) {
                const x =
                    state.col * (triangleSize * 0.5) + triangleSize / 2 + canvasXPosition;
                const y = state.row * triangleSize + triangleSize / 2;
                const flipped = (state.row + state.col) % 2 !== 0;

                drawTriangle(outlineCtx, x, y, 0, flipped);
            }
        });

        // Fill growing triangles
        triangleStates.forEach((state) => {
            const shouldBeVisible = state.order <= animationProgress;
            const targetScale = shouldBeVisible ? 1 : 0;

            const newScale = state.scale + (targetScale - state.scale) * animationSpeed;

            if (Math.abs(newScale - state.scale) > 0.001) {
                state.scale = newScale;
                needsUpdate = true;
            }

            if (state.scale >= SCALE_THRESHOLD) {
                const x =
                    state.col * (triangleSize * 0.5) + triangleSize / 2 + canvasXPosition;
                const y = state.row * triangleSize + triangleSize / 2;
                const flipped = (state.row + state.col) % 2 !== 0;

                drawTriangle(fillCtx, x, y, state.scale, flipped);
            }
        });

        if (needsUpdate)
            animationFrameId = requestAnimationFrame(() => drawGrid(scrollProgress));
    }

    // Create random triangle animation order
    function initializeTriangles() {
        const cols = Math.ceil(window.innerWidth / (triangleSize * 0.5)) + 6;
        const rows = Math.ceil(window.innerHeight / (triangleSize * 0.5));
        const totalTriangles = rows * cols;

        const positions = [];
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                positions.push({ row: r, col: c, key: `${r}-${c}` });
            }
        }

        // Shuffle animation order
        for (let i = positions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [positions[i], positions[j]] = [positions[j], positions[i]];
        }

        positions.forEach((pos, index) => {
            triangleStates.set(pos.key, {
                order: index / totalTriangles,
                scale: 0,
                row: pos.row,
                col: pos.col,
            });
        });
    }

    initializeTriangles();
    drawGrid();

    window.addEventListener("resize", () => {
        setCanvasSize(outlineCanvas, outlineCtx);
        setCanvasSize(fillCanvas, fillCtx);

        triangleStates.clear();
        initializeTriangles();
        drawGrid(0);
    });

    // ⭐ FIXED ScrollTrigger block
    ScrollTrigger.create({
        trigger: stickySection,
        start: "top top",
        end: `+=${stickyHeight}px`,
        pin: true,

        onUpdate: (self) => {
            // FIXED: correct spelling
            // canvasXPosition = -self.progress * (triangleSize * 2);
            canvasXPosition = -self.progress * 200;


            drawGrid(self.progress);

            const cards = document.querySelector(".cards");

            const progress = Math.min(self.progress / 0.654, 1);

            gsap.set(cards, {
                x: -progress * window.innerWidth * 2,
            });
        }
    });
});
