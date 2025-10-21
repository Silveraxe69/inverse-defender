// 🔹 Canvas Setup
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
resizeCanvas();

window.addEventListener("resize", resizeCanvas);
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

// 🔹 Game Variables
let score = 0;
let highScore = localStorage.getItem("highScore") || 0;
let lives = 5;
let enemies = [];
let gravityZones = [];
let powerUps = [];
let gameInterval;
let enemyInterval;
let powerupInterval;
let gameRunning = false;
let musicOn = true;
let soundOn = true;

// 🔹 Audio placeholders
const bgMusic = new Audio("https://freesound.org/data/previews/466/466725_8885526-lq.mp3");
bgMusic.loop = true;
bgMusic.volume = 0.2;

const clickSound = new Audio("https://freesound.org/data/previews/256/256113_3263906-lq.mp3");
const reverseSound = new Audio("https://freesound.org/data/previews/198/198841_2859973-lq.mp3");
const gameoverSound = new Audio("https://freesound.org/data/previews/331/331912_3248244-lq.mp3");
const powerupSound = new Audio("https://freesound.org/data/previews/469/469190_8386273-lq.mp3");

// 🔹 Player Cannon
const player = {
    x: canvas.width / 2,
    y: canvas.height - 50,
    width: 60,
    height: 30,
    color: "cyan"
};

// 🔹 Enemy Classes
class Enemy {
    constructor(x, y, type="normal") {
        this.x = x;
        this.y = y;
        this.radius = 20;
        this.speed = type==="fast"? 5 : 2;
        this.type = type;
        this.armored = type==="armored";
        this.split = type==="splitter";
    }
    draw() {
        ctx.fillStyle = this.armored ? "orange" : this.type==="fast"? "red":"white";
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2);
        ctx.fill();
    }
    update() {
        this.y += this.speed;
    }
}

// 🔹 Gravity Zone
class GravityZone {
    constructor(x, y, duration=2000, size=60) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.created = Date.now();
        this.duration = duration;
    }
    draw() {
        ctx.strokeStyle = "lime";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI*2);
        ctx.stroke();
    }
    expired() {
        return Date.now() - this.created > this.duration;
    }
}

// 🔹 PowerUp Class
class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.radius = 15;
        this.type = type; // "bigZone" or "slowMotion"
    }
    draw() {
        ctx.fillStyle = this.type==="bigZone"? "blue":"purple";
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2);
        ctx.fill();
    }
}

// 🔹 Event Listeners
canvas.addEventListener("click", (e)=>{
    if(!gameRunning) return;
    fireGravityZone(e.clientX, e.clientY);
});

canvas.addEventListener("touchstart", (e)=>{
    if(!gameRunning) return;
    const touch = e.touches[0];
    fireGravityZone(touch.clientX, touch.clientY);
});

// 🔹 Functions
function fireGravityZone(x, y) {
    gravityZones.push(new GravityZone(x, y, activePowerUp==="bigZone"? 3000:2000, activePowerUp==="bigZone"? 100:60));
    if(soundOn) clickSound.play();
}

function spawnEnemy() {
    const x = Math.random() * (canvas.width-40)+20;
    const types = ["normal","fast","armored","splitter"];
    const type = types[Math.floor(Math.random()*types.length)];
    enemies.push(new Enemy(x, -30, type));
}

function spawnPowerUp() {
    const x = Math.random() * (canvas.width-40)+20;
    const y = Math.random() * (canvas.height/2);
    const type = Math.random()>0.5 ? "bigZone":"slowMotion";
    powerUps.push(new PowerUp(x, y, type));
}

// 🔹 Active PowerUp
let activePowerUp = null;
let powerUpTimer = 0;

function applyPowerUp(type) {
    activePowerUp = type;
    powerUpTimer = Date.now();
    if(soundOn) powerupSound.play();
}

// 🔹 Game Loop
function gameLoop() {
    ctx.clearRect(0,0,canvas.width,canvas.height);

    // Draw player
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x-player.width/2, player.y-player.height/2, player.width, player.height);

    // Draw and update enemies
    enemies.forEach((enemy,i)=>{
        enemy.update();
        enemy.draw();

        // Check gravity zone collisions
        gravityZones.forEach((zone,j)=>{
            const dx = enemy.x - zone.x;
            const dy = enemy.y - zone.y;
            const dist = Math.sqrt(dx*dx+dy*dy);
            if(dist < zone.size+enemy.radius){
                if(soundOn) reverseSound.play();

                // Splitter logic
                if(enemy.split){
                    enemies.push(new Enemy(enemy.x-20, enemy.y, "normal"));
                    enemies.push(new Enemy(enemy.x+20, enemy.y, "normal"));
                }

                enemies.splice(i,1);
                score += enemy.armored? 3:1;
            }
        });

        // Enemy hits base
        if(enemy.y > canvas.height+enemy.radius){
            enemies.splice(i,1);
            lives--;
            if(lives<=0) endGame();
        }
    });

    // Draw gravity zones
    gravityZones.forEach((zone,i)=>{
        zone.draw();
        if(zone.expired()) gravityZones.splice(i,1);
    });

    // Draw and check powerups
    powerUps.forEach((p,i)=>{
        p.draw();
        const dx = p.x - player.x;
        const dy = p.y - player.y;
        const dist = Math.sqrt(dx*dx+dy*dy);
        if(dist < p.radius + player.width/2){
            applyPowerUp(p.type);
            powerUps.splice(i,1);
        }
    });

    // Powerup duration (5 seconds)
    if(activePowerUp && Date.now()-powerUpTimer>5000){
        activePowerUp=null;
    }

    // Update UI
    document.getElementById("score").innerText = "Score: "+score;
    document.getElementById("lives").innerText = "Lives: "+lives;
    document.getElementById("powerup").innerText = "Power-up: "+(activePowerUp||"None");

    requestAnimationFrame(gameLoop);
}

// 🔹 Start, Pause, Restart, Menu
function startGame() {
    score=0; lives=5; enemies=[]; gravityZones=[]; powerUps=[];
    gameRunning=true;
    document.getElementById("startScreen").classList.add("hidden");
    document.getElementById("ui").classList.remove("hidden");

    if(musicOn) bgMusic.play();

    gameLoop();
    enemyInterval = setInterval(spawnEnemy, 1000);
    powerupInterval = setInterval(spawnPowerUp, 10000);
}

function pauseGame() {
    gameRunning=false;
    clearInterval(enemyInterval);
    clearInterval(powerupInterval);
    document.getElementById("pauseScreen").classList.remove("hidden");
}

function resumeGame() {
    gameRunning=true;
    document.getElementById("pauseScreen").classList.add("hidden");
    enemyInterval = setInterval(spawnEnemy, 1000);
    powerupInterval = setInterval(spawnPowerUp, 10000);
    gameLoop();
}

function restartGame() {
    document.getElementById("gameOverScreen").classList.add("hidden");
    startGame();
}

function returnToMenu() {
    gameRunning=false;
    clearInterval(enemyInterval);
    clearInterval(powerupInterval);
    document.getElementById("gameOverScreen").classList.add("hidden");
    document.getElementById("pauseScreen").classList.add("hidden");
    document.getElementById("ui").classList.add("hidden");
    document.getElementById("startScreen").classList.remove("hidden");
    if(musicOn) bgMusic.pause();
}

// 🔹 End Game
function endGame() {
    gameRunning=false;
    clearInterval(enemyInterval);
    clearInterval(powerupInterval);
    document.getElementById("finalScore").innerText = score;
    document.getElementById("highScoreDisplay").innerText = Math.max(highScore, score);
    document.getElementById("gameOverScreen").classList.remove("hidden");

    if(score>highScore){
        highScore=score;
        localStorage.setItem("highScore", highScore);
    }

    if(soundOn) gameoverSound.play();
}

// 🔹 Settings
function openSettings(){
    document.getElementById("settingsScreen").classList.remove("hidden");
}
function closeSettings(){
    document.getElementById("settingsScreen").classList.add("hidden");
}
function toggleMusic(){
    musicOn = document.getElementById("musicToggle").checked;
    if(!musicOn) bgMusic.pause();
}
function toggleSound(){
    soundOn = document.getElementById("soundToggle").checked;
}

// 🔹 Instructions placeholder
function showInstructions(){
    alert("Tap/click to fire a Gravity Zone. Reverse enemies before they hit the bottom. Collect power-ups for special effects!");
}
