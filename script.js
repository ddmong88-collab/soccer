const quizData = window.quizData;

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const questionBox = document.getElementById('question-box');
const questionText = document.getElementById('question-text');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const finalScoreEl = document.getElementById('final-score');

// Resize canvas to match container
function resize() {
  canvas.width = canvas.parentElement.clientWidth;
  canvas.height = canvas.parentElement.clientHeight;
}
window.addEventListener('resize', resize);
resize();

// Game State
let currentQuestionIndex = 0;
let score = 0;
let isGameOver = false;
let isPlaying = false;
let fallSpeed = 1.5;
let questions = [];

// Player
const player = {
  x: canvas.width / 2,
  y: canvas.height - 80,
  width: 50,
  height: 50,
  speed: 5,
  dx: 0
};

// Arrays
let bullets = [];
let targets = [];
let particles = [];

// Controls
const keys = {
  ArrowLeft: false,
  ArrowRight: false,
  Space: false
};

document.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft') keys.ArrowLeft = true;
  if (e.code === 'ArrowRight') keys.ArrowRight = true;
  if (e.code === 'Space') {
    if (isPlaying && !keys.Space) shoot();
    keys.Space = true;
  }
});

document.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft') keys.ArrowLeft = false;
  if (e.code === 'ArrowRight') keys.ArrowRight = false;
  if (e.code === 'Space') keys.Space = false;
});

// Touch/Mouse Controls
canvas.addEventListener('pointerdown', (e) => {
  if (!isPlaying) return;
  const rect = canvas.getBoundingClientRect();
  const tapX = e.clientX - rect.left;
  
  // Move player to tap X gradually or instantly? Let's just set destination
  player.targetX = tapX;
  shoot();
});

canvas.addEventListener('pointermove', (e) => {
  if (!isPlaying) return;
  const rect = canvas.getBoundingClientRect();
  player.targetX = e.clientX - rect.left;
});

function shoot() {
  bullets.push({
    x: player.x,
    y: player.y - player.height / 2,
    radius: 8,
    speed: 7,
    color: '#fbbf24' // soccer ball color
  });
}

function shuffle(array) {
  let currentIndex = array.length,  randomIndex;
  while (currentIndex != 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex], array[currentIndex]];
  }
  return array;
}

function loadQuestion() {
  if (currentQuestionIndex >= questions.length) {
    endGame();
    return;
  }
  
  const q = questions[currentQuestionIndex];
  questionText.innerText = q.question;
  
  let options = [...q.options];
  options = shuffle(options);
  
  targets = [];
  const spacing = canvas.width / options.length;
  const targetWidth = Math.min(110, spacing - 10);
  
  options.forEach((opt, index) => {
    targets.push({
      x: spacing * index + spacing / 2,
      y: -50, // start above screen
      width: targetWidth,
      height: 40,
      text: opt,
      isCorrect: opt === q.answer,
      speed: fallSpeed + (Math.random() * 0.5 - 0.25)
    });
  });
  
  levelEl.innerText = currentQuestionIndex + 1;
}

function createParticles(x, y, color) {
  for (let i = 0; i < 15; i++) {
    particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 10,
      vy: (Math.random() - 0.5) * 10,
      life: 1,
      color: color
    });
  }
}

function update() {
  if (!isPlaying) return;
  
  // Player movement
  if (keys.ArrowLeft) player.x -= player.speed;
  if (keys.ArrowRight) player.x += player.speed;
  
  // Touch movement
  if (player.targetX !== undefined) {
    if (Math.abs(player.x - player.targetX) > player.speed) {
      player.x += player.x < player.targetX ? player.speed : -player.speed;
    }
  }

  // Bounds
  if (player.x < player.width/2) player.x = player.width/2;
  if (player.x > canvas.width - player.width/2) player.x = canvas.width - player.width/2;
  player.y = canvas.height - 80;

  // Bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].y -= bullets[i].speed;
    if (bullets[i].y < 0) {
      bullets.splice(i, 1);
    }
  }
  
  // Targets
  for (let i = targets.length - 1; i >= 0; i--) {
    targets[i].y += targets[i].speed;
    if (targets[i].y > canvas.height + 50) {
      targets[i].y = -50; // loop back to top
    }
  }

  // Collision Bullet vs Target
  for (let i = bullets.length - 1; i >= 0; i--) {
    let bulletHit = false;
    for (let j = targets.length - 1; j >= 0; j--) {
      const b = bullets[i];
      const t = targets[j];
      
      // Simple AABB collision
      if (b && t && b.x > t.x - t.width/2 && b.x < t.x + t.width/2 && 
          b.y - b.radius < t.y + t.height/2 && b.y + b.radius > t.y - t.height/2) {
        
        bulletHit = true;
        if (t.isCorrect) {
          createParticles(t.x, t.y, '#10b981'); // Green
          score += 100;
          scoreEl.innerText = score;
          currentQuestionIndex++;
          fallSpeed += 0.3; // increase difficulty
          loadQuestion();
        } else {
          createParticles(t.x, t.y, '#ef4444'); // Red
          score -= 20;
          if (score < 0) score = 0;
          scoreEl.innerText = score;
          t.y = -50; // just push it back up
        }
        break;
      }
    }
    if (bulletHit) {
      bullets.splice(i, 1);
    }
  }

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].x += particles[i].vx;
    particles[i].y += particles[i].vy;
    particles[i].life -= 0.02;
    if (particles[i].life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function drawPlayer(x, y) {
  ctx.save();
  ctx.translate(x, y);
  
  // Robot Body
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(-20, -20, 40, 40);
  
  // Head
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.arc(0, -25, 15, 0, Math.PI * 2);
  ctx.fill();
  
  // Eyes
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-6, -28, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -28, 4, 0, Math.PI * 2); ctx.fill();
  
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(-6, -28, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -28, 2, 0, Math.PI * 2); ctx.fill();

  // Wheels
  ctx.fillStyle = '#333';
  ctx.fillRect(-25, 0, 8, 20);
  ctx.fillRect(17, 0, 8, 20);

  ctx.restore();
}

function draw() {
  // Clear bg
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  if (!isPlaying) return;

  // Draw targets
  targets.forEach(t => {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(t.x - t.width/2, t.y - t.height/2, t.width, t.height);
    
    ctx.strokeStyle = t.isCorrect ? '#10b981' : '#ef4444'; // Just for debugging we wouldn't show color normally. Let's make all border same.
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.strokeRect(t.x - t.width/2, t.y - t.height/2, t.width, t.height);

    ctx.fillStyle = '#0f172a';
    const fontSize = Math.min(16, Math.max(10, Math.floor(t.width / 6.5)));
    ctx.font = fontSize + 'px Jua';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t.text, t.x, t.y);
  });

  // Draw bullets
  bullets.forEach(b => {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    // Soccer ball pattern (simple)
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius/2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Draw player
  drawPlayer(player.x, player.y);

  // Draw particles
  particles.forEach(p => {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI*2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

function gameLoop() {
  update();
  draw();
  if (!isGameOver) {
    requestAnimationFrame(gameLoop);
  }
}

function startGame() {
  questions = shuffle([...quizData]);
  currentQuestionIndex = 0;
  score = 0;
  fallSpeed = 1.5;
  bullets = [];
  particles = [];
  player.x = canvas.width / 2;
  
  scoreEl.innerText = score;
  
  startScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
  questionBox.classList.remove('hidden');
  
  isPlaying = true;
  isGameOver = false;
  
  loadQuestion();
  gameLoop();
}

function endGame() {
  isPlaying = false;
  isGameOver = true;
  questionBox.classList.add('hidden');
  gameOverScreen.classList.remove('hidden');
  const endMessageEl = document.getElementById('end-message');
  if (endMessageEl) {
    endMessageEl.innerText = "🎉 챌린지 성공! 🎉";
  }
  finalScoreEl.innerText = score;
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

// Initial draw empty
draw();
