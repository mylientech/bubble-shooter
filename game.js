(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("score");
  const shotsEl = document.getElementById("shots");
  const bestEl = document.getElementById("best");
  const nextEl = document.getElementById("next-color");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayMessage = document.getElementById("overlay-message");
  const startButton = document.getElementById("start-button");

  const WIDTH = 360, HEIGHT = 560, RADIUS = 16;
  const COLS = 10, ROWS = 15, STEP_X = 36, STEP_Y = 31;
  const COLORS = ["#ff91b7", "#ad91ec", "#75c8ee", "#83d8b1", "#ffd16f"];
  const DARK_COLORS = ["#e76c9a", "#8768cb", "#4a9fc8", "#54b98d", "#e9ad42"];

  let board, score, shotsLeft, best, currentColor, nextColor;
  let projectile = null, particles = [], aim = { x: 180, y: 240 };
  let running = false, finished = false, animationId = null;

  try { best = Number(localStorage.getItem("pastelBubbleBest") || 0); }
  catch { best = 0; }

  const xOf = col => 18 + col * STEP_X;
  const yOf = row => 43 + row * STEP_Y;
  const randomColor = () => Math.floor(Math.random() * COLORS.length);

  function updateUI() {
    scoreEl.textContent = score;
    shotsEl.textContent = shotsLeft;
    bestEl.textContent = best;
    nextEl.style.background = COLORS[nextColor];
  }

  function createBoard() {
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < COLS; col++) {
        if (row >= 5 && Math.random() < 0.15) continue;
        board[row][col] = randomColor();
      }
    }
    // Bảo đảm mỗi màu đều xuất hiện ở hàng đầu.
    for (let color = 0; color < COLORS.length; color++) board[0][color] = color;
  }

  function drawBubble(x, y, colorIndex, radius = RADIUS) {
    const color = COLORS[colorIndex];
    const gradient = ctx.createRadialGradient(
      x - radius * .38, y - radius * .4, 1, x, y, radius
    );
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(.2, color);
    gradient.addColorStop(1, DARK_COLORS[colorIndex]);
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 5;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#ffffffa8";
    ctx.beginPath();
    ctx.ellipse(x - radius * .36, y - radius * .4, radius * .27, radius * .15, -.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#fffafd";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Các chấm trang trí nền.
    for (let i = 0; i < 24; i++) {
      ctx.globalAlpha = .45;
      ctx.fillStyle = i % 2 ? "#f5ddec" : "#e9e1fa";
      ctx.beginPath();
      ctx.arc((i * 73 + 24) % WIDTH, (i * 97 + 20) % HEIGHT, 2 + i % 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Vạch cảnh báo.
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = "#efcede";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 451); ctx.lineTo(WIDTH, 451); ctx.stroke();
    ctx.setLineDash([]);

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (board[row][col] !== null) drawBubble(xOf(col), yOf(row), board[row][col]);
      }
    }

    if (running && !projectile && !finished) {
      const direction = getAimDirection();
      ctx.setLineDash([4, 7]);
      ctx.strokeStyle = "#c8b5d8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(180, 510);
      ctx.lineTo(180 + direction.x * 125, 510 + direction.y * 125);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Bệ phóng và bóng hiện tại.
    ctx.fillStyle = "#e9d8f3";
    ctx.beginPath(); ctx.arc(180, 520, 25, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#c7a6df";
    ctx.beginPath(); ctx.roundRect(169, 502, 22, 24, 8); ctx.fill();
    drawBubble(180, 510, currentColor, 14);

    if (projectile) drawBubble(projectile.x, projectile.y, projectile.color);

    particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / 30);
      ctx.fillStyle = COLORS[p.color];
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#b5a3c2";
    ctx.font = "11px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("AIM & SHOOT ✨", 180, 553);
  }

  function getAimDirection() {
    let dx = aim.x - 180, dy = aim.y - 510;
    const length = Math.hypot(dx, dy) || 1;
    dx /= length; dy /= length;
    if (dy > -.15) {
      dy = -.15;
      const adjustedLength = Math.hypot(dx, dy);
      dx /= adjustedLength; dy /= adjustedLength;
    }
    return { x: dx, y: dy };
  }

  function getNeighbors(row, col) {
    return [[row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]];
  }

  function findGroup(row, col, color) {
    const stack = [[row, col]], visited = new Set(), group = [];
    while (stack.length) {
      const [r, c] = stack.pop();
      const key = `${r},${c}`;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS ||
          visited.has(key) || board[r][c] !== color) continue;
      visited.add(key);
      group.push([r, c]);
      getNeighbors(r, c).forEach(point => stack.push(point));
    }
    return group;
  }

  function addParticles(row, col, color) {
    for (let i = 0; i < 5; i++) {
      particles.push({
        x: xOf(col), y: yOf(row), radius: 3 + Math.random() * 4,
        color, life: 30, vx: (Math.random() - .5) * 4, vy: -Math.random() * 3
      });
    }
  }

  function removeFloatingBubbles() {
    const connected = new Set();
    const stack = [];
    for (let col = 0; col < COLS; col++) {
      if (board[0][col] !== null) stack.push([0, col]);
    }
    while (stack.length) {
      const [r, c] = stack.pop();
      const key = `${r},${c}`;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS ||
          connected.has(key) || board[r][c] === null) continue;
      connected.add(key);
      getNeighbors(r, c).forEach(point => stack.push(point));
    }

    let removed = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (board[r][c] !== null && !connected.has(`${r},${c}`)) {
          addParticles(r, c, board[r][c]);
          board[r][c] = null;
          removed++;
        }
      }
    }
    return removed;
  }

  function attachBubble(x, y, color) {
    const candidates = [];
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (board[row][col] !== null) continue;
        const touches = row === 0 || getNeighbors(row, col).some(([r, c]) =>
          r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] !== null
        );
        if (touches) {
          candidates.push({
            row, col,
            distance: (xOf(col) - x) ** 2 + (yOf(row) - y) ** 2
          });
        }
      }
    }
    if (!candidates.length) return endGame(false);

    candidates.sort((a, b) => a.distance - b.distance);
    const spot = candidates[0];
    board[spot.row][spot.col] = color;

    const group = findGroup(spot.row, spot.col, color);
    if (group.length >= 3) {
      group.forEach(([r, c]) => {
        addParticles(r, c, color);
        board[r][c] = null;
      });
      score += group.length * 10;
      score += removeFloatingBubbles() * 15;
    }

    shotsLeft--;
    currentColor = nextColor;
    nextColor = randomColor();

    if (score > best) {
      best = score;
      try { localStorage.setItem("pastelBubbleBest", String(best)); } catch {}
    }
    updateUI();

    if (board.every(row => row.every(cell => cell === null))) return endGame(true);
    if (shotsLeft <= 0 || board.some((row, r) =>
      row.some(cell => cell !== null) && yOf(r) + RADIUS >= 451
    )) return endGame(false);

    draw();
  }

  function shoot() {
    if (!running || projectile || finished) return;
    const direction = getAimDirection();
    projectile = {
      x: 180, y: 510,
      vx: direction.x * 9, vy: direction.y * 9,
      color: currentColor
    };
  }

  function endGame(won) {
    running = false;
    finished = true;
    projectile = null;
    overlayTitle.textContent = won ? "You Win! 🏆" : "Game Over!";
    overlayMessage.textContent = won
      ? `Bạn đã dọn sạch bảng bóng với ${score} điểm. Tuyệt vời!`
      : `Bạn đạt ${score} điểm. Thử lại để phá kỷ lục nhé!`;
    startButton.textContent = "Chơi lại 💗";
    overlay.classList.remove("hidden");
    updateUI();
    draw();
  }

  function startGame() {
    score = 0;
    shotsLeft = 30;
    currentColor = randomColor();
    nextColor = randomColor();
    projectile = null;
    particles = [];
    finished = false;
    running = true;
    aim = { x: 180, y: 240 };
    createBoard();
    overlay.classList.add("hidden");
    updateUI();
    draw();
  }

  function handlePointer(event) {
    const rect = canvas.getBoundingClientRect();
    aim = {
      x: (event.clientX - rect.left) * WIDTH / rect.width,
      y: (event.clientY - rect.top) * HEIGHT / rect.height
    };
    if (running && !projectile && aim.y < 490) shoot();
    draw();
  }

  function animate() {
    if (projectile) {
      projectile.x += projectile.vx;
      projectile.y += projectile.vy;
      if (projectile.x < RADIUS || projectile.x > WIDTH - RADIUS) {
        projectile.vx *= -1;
        projectile.x = Math.max(RADIUS, Math.min(WIDTH - RADIUS, projectile.x));
      }

      let collision = projectile.y < RADIUS + 10;
      for (let r = 0; r < ROWS && !collision; r++) {
        for (let c = 0; c < COLS; c++) {
          if (board[r][c] !== null &&
              Math.hypot(projectile.x - xOf(c), projectile.y - yOf(r)) < RADIUS * 2 - 1) {
            collision = true;
            break;
          }
        }
      }
      if (collision) {
        const landed = projectile;
        projectile = null;
        attachBubble(landed.x, landed.y, landed.color);
      }
    }

    particles = particles.filter(p => p.life > 0);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += .12; p.life--;
    });
    draw();
    animationId = requestAnimationFrame(animate);
  }

  canvas.addEventListener("pointerdown", event => {
    event.preventDefault();
    handlePointer(event);
  });
  canvas.addEventListener("pointermove", event => {
    if (!running || projectile) return;
    const rect = canvas.getBoundingClientRect();
    aim = {
      x: (event.clientX - rect.left) * WIDTH / rect.width,
      y: (event.clientY - rect.top) * HEIGHT / rect.height
    };
    draw();
  });

  startButton.addEventListener("click", startGame);
  document.getElementById("restart-button").addEventListener("click", startGame);

  score = 0; shotsLeft = 30; currentColor = 0; nextColor = 1;
  createBoard();
  updateUI();
  draw();
  if (animationId === null) animate();
})();
