// ══════════════════════════════════════════
//  MK RUSH – script.js
// ══════════════════════════════════════════

// ── Assets ──
var imgChampi, imgCoin, imgStar, imgGoomba, imgBomb, imgBanana, roadImg;

// ── Sons ──
var sndAmbience, sndPointUp, sndPointDown, sndWin;

// ── Canvas ──
var CANVAS_W = 360;
var CANVAS_H = 640;

// ── Couloirs ──
var LANES       = [80, 180, 280];
var currentLane = 1;
var PLAYER_Y    = 530;

// ── Déplacement joueur ──
var currentX, targetX;
var LERP_SPEED = 0.2;

// ── Route ──
var roadY      = 0;
var ROAD_SPEED = 4;

// ── Sprites ──
var player;
var grpCoins, grpStars, grpGoombas, grpBombs, grpBananas;

// ── Score ──
var coinCount  = 0;
var starCount  = 0;
var totalItems = 0;
var WIN_COUNT  = 5;

// ── Spawn ──
var SPAWN_INTERVAL = 85;
var spawnTimer     = 0;

// ── Effets texte ──
var effects = [];

// ── État ──
var gameRunning = false;

// ── Animation HUD ──
var hudPulse = 0;       // timer de pulse quand on gagne un point
var lastTotal = 0;      // pour détecter un changement

// ══════════════════════════════════════════
function preload() {
    imgChampi  = loadImage("asset/mk_champi.png");
    imgCoin    = loadImage("asset/mk_coin.png");
    imgStar    = loadImage("asset/mk_stars.png");
    imgGoomba  = loadImage("asset/mk_goomba.png");
    imgBomb    = loadImage("asset/mk_bombe.png");
    imgBanana  = loadImage("asset/mk_banane.png");
    roadImg    = loadImage("asset/road_frame.png");

    sndAmbience  = loadSound("asset/rainbow_ambience.mp3");
    sndPointUp   = loadSound("asset/point_up.mp3");
    sndPointDown = loadSound("asset/point_down.mp3");
    sndWin       = loadSound("asset/winning.mp3");
}

function setup() {
    var cnv = createCanvas(CANVAS_W, CANVAS_H);
    cnv.parent('canvas-container');
    cnv.style('border-radius', '16px');
    noLoop();
}

// ══════════════════════════════════════════
function gameStart() {
    coinCount   = 0;
    starCount   = 0;
    totalItems  = 0;
    lastTotal   = 0;
    hudPulse    = 0;
    spawnTimer  = 0;
    roadY       = 0;
    effects     = [];
    currentLane = 1;
    gameRunning = true;

    if (typeof allSprites !== 'undefined') {
        while (allSprites.length > 0) { allSprites[0].remove(); }
    }

    currentX = LANES[currentLane];
    targetX  = LANES[currentLane];

    player = createSprite(currentX, PLAYER_Y);
    player.addImage(imgChampi);
    player.scale     = 0.055;
    player.immovable = true;

    grpCoins   = new Group();
    grpStars   = new Group();
    grpGoombas = new Group();
    grpBombs   = new Group();
    grpBananas = new Group();

    applyVolumes();
    if (sndAmbience && !sndAmbience.isPlaying()) sndAmbience.loop();
    loop();
}

function gameStop() {
    gameRunning = false;
    noLoop();
    if (sndAmbience && sndAmbience.isPlaying()) sndAmbience.stop();
}

// ══════════════════════════════════════════
function draw() {
    if (!gameRunning) { background(20, 20, 50); return; }

    background(20, 20, 50);

    // Route
    roadY = (roadY + ROAD_SPEED) % roadImg.height;
    var tilesNeeded = ceil(CANVAS_H / roadImg.height) + 2;
    for (var i = 0; i < tilesNeeded; i++) {
        var yPos = -roadImg.height + roadY + (i - 1) * roadImg.height;
        image(roadImg, 0, yPos, CANVAS_W, roadImg.height);
    }

    // Spawn
    spawnTimer++;
    if (spawnTimer >= SPAWN_INTERVAL) { spawnTimer = 0; spawnItem(); }

    // Descente
    moveGroup(grpCoins);
    moveGroup(grpStars);
    moveGroup(grpGoombas);
    moveGroup(grpBombs);
    moveGroup(grpBananas);

    // Joueur
    currentX = lerp(currentX, targetX, LERP_SPEED);
    if (abs(currentX - targetX) < 0.5) currentX = targetX;
    player.position.x = currentX;

    // Collisions
    checkCollect(grpCoins,    1, [255,215,0],   "+1 🪙");
    checkCollect(grpStars,    2, [255,240,80],  "+2 ⭐");
    checkObstacle(grpGoombas, 1, [200,140,90],  "-1 👾");
    checkObstacle(grpBombs,   2, [140,140,220], "-2 💣");
    checkObstacle(grpBananas, 1, [220,200,50],  "-1 🍌");

    // Pulse HUD si score a changé
    if (totalItems !== lastTotal) {
        hudPulse = 18;
        lastTotal = totalItems;
    }
    if (hudPulse > 0) hudPulse--;

    drawSprites();
    drawEffects();
    drawHUD();
}

// ══════════════════════════════════════════
function moveGroup(grp) {
    if (!grp) return;
    for (var i = grp.length - 1; i >= 0; i--) {
        var s = grp[i];
        s.position.y += ROAD_SPEED + 1;
        if (s.position.y > CANVAS_H + 50) s.remove();
    }
}

function checkCollect(grp, pts, col, label) {
    if (!grp) return;
    for (var i = grp.length - 1; i >= 0; i--) {
        var s = grp[i];
        if (abs(currentX - s.position.x) < 32 && abs(PLAYER_Y - s.position.y) < 36) {
            addEffect(s.position.x, s.position.y, label, col);
            totalItems = min(totalItems + pts, WIN_COUNT);
            if (label.indexOf("🪙") !== -1) coinCount += pts;
            else                             starCount += pts;
            s.remove();
            if (sndPointUp) sndPointUp.play();
            if (totalItems >= WIN_COUNT) { doWin(); return; }
        }
    }
}

function checkObstacle(grp, pts, col, label) {
    if (!grp) return;
    for (var i = grp.length - 1; i >= 0; i--) {
        var s = grp[i];
        if (abs(currentX - s.position.x) < 32 && abs(PLAYER_Y - s.position.y) < 36) {
            addEffect(s.position.x, s.position.y, label, col);
            totalItems = max(totalItems - pts, 0);
            s.remove();
            if (sndPointDown) sndPointDown.play();
        }
    }
}

function spawnItem() {
    var lane = floor(random(3));
    var x    = LANES[lane];
    var rand = random();
    var sp;

    if (rand < 0.40) {
        sp = createSprite(x, -30); sp.addImage(imgCoin);   sp.scale = 0.04;  grpCoins.add(sp);
    } else if (rand < 0.68) {
        sp = createSprite(x, -30); sp.addImage(imgStar);   sp.scale = 0.12;  grpStars.add(sp);
    } else if (rand < 0.80) {
        sp = createSprite(x, -30); sp.addImage(imgGoomba); sp.scale = 0.08;  grpGoombas.add(sp);
    } else if (rand < 0.90) {
        sp = createSprite(x, -30); sp.addImage(imgBomb);   sp.scale = 0.07;  grpBombs.add(sp);
    } else {
        sp = createSprite(x, -30); sp.addImage(imgBanana); sp.scale = 0.1;  grpBananas.add(sp);
    }
}

// ══════════════════════════════════════════
//  Effets flottants
// ══════════════════════════════════════════
function addEffect(x, y, label, col) {
    effects.push({ x:x, y:y, label:label, col:col, life:50 });
}

function drawEffects() {
    textAlign(CENTER);
    for (var i = effects.length - 1; i >= 0; i--) {
        var e = effects[i];
        e.life--;
        var a  = map(e.life, 50, 0, 255, 0);
        var dy = map(e.life, 50, 0, 0, -35);
        fill(e.col[0], e.col[1], e.col[2], a);
        textSize(16);
        textStyle(BOLD);
        text(e.label, e.x, e.y + dy);
        textStyle(NORMAL);
        if (e.life <= 0) effects.splice(i, 1);
    }
}

// ══════════════════════════════════════════
//  HUD — scoreboard épuré
// ══════════════════════════════════════════
function drawHUD() {
    var HUD_H   = 62;
    var HUD_PAD = 14;

    // ── Fond HUD avec dégradé simulé ──
    noStroke();
    // Couche de base sombre
    fill(8, 8, 25, 210);
    rect(0, 0, CANVAS_W, HUD_H, 0, 0, 16, 16);
    // Liseré doré en bas
    fill(255, 215, 0, 60);
    rect(0, HUD_H - 2, CANVAS_W, 2);
    // Reflet lumineux en haut
    fill(255, 255, 255, 18);
    rect(0, 0, CANVAS_W, 3, 0, 0, 2, 2);

    // ── Titre centré ──
    var pulse = hudPulse > 0 ? map(hudPulse, 18, 0, 1.15, 1.0) : 1.0;

    noStroke();
    fill(180, 160, 255, 180);
    textSize(7);
    textAlign(CENTER);
    text("PROGRESSION", CANVAS_W / 2, 13);

    // ── 5 cases étoiles ──
    var starSize   = 26;
    var starGap    = 10;
    var totalW     = WIN_COUNT * starSize + (WIN_COUNT - 1) * starGap;
    var startX     = (CANVAS_W - totalW) / 2;
    var starY      = 30;

    for (var i = 0; i < WIN_COUNT; i++) {
        var cx = startX + i * (starSize + starGap) + starSize / 2;
        var cy = starY + starSize / 2;
        var filled = i < totalItems;

        // Ombre portée
        if (filled) {
            fill(180, 140, 0, 80);
            ellipse(cx + 2, cy + 3, starSize * pulse, starSize * pulse);
        }

        // Fond de la case (vide = gris foncé, plein = doré)
        if (filled) {
            // Halo doré
            fill(255, 215, 0, 40);
            ellipse(cx, cy, starSize * 1.6 * pulse, starSize * 1.6 * pulse);
            // Cercle principal doré
            fill(255, 200, 0);
            stroke(255, 240, 100);
            strokeWeight(2);
            ellipse(cx, cy, starSize * pulse, starSize * pulse);
            // Reflet interne
            noStroke();
            fill(255, 255, 180, 120);
            ellipse(cx - 3, cy - 3, 8 * pulse, 8 * pulse);
        } else {
            // Case vide
            fill(30, 28, 55);
            stroke(70, 60, 100);
            strokeWeight(1.5);
            ellipse(cx, cy, starSize, starSize);
            // Petit cercle interne vide
            noStroke();
            fill(50, 45, 80);
            ellipse(cx, cy, starSize * 0.45, starSize * 0.45);
        }
    }

    noStroke();

    // ── Compteur textuel discret ──
    fill(200, 190, 255, 160);
    textSize(7);
    textAlign(CENTER);
    text(totalItems + " / " + WIN_COUNT, CANVAS_W / 2, HUD_H - 6);

    // ── Hint bas ──
    fill(255, 255, 255, 70);
    textSize(7);
    textAlign(CENTER);
    text('← → ou swipe', CANVAS_W / 2, CANVAS_H - 8);
}

// ══════════════════════════════════════════
//  Victoire
// ══════════════════════════════════════════
function doWin() {
    gameRunning = false;
    noLoop();
    if (sndAmbience && sndAmbience.isPlaying()) sndAmbience.stop();
    if (sndWin) sndWin.play();
    var c = coinCount, s = starCount;
    setTimeout(function() {
        if (typeof window.triggerWin === 'function') window.triggerWin(c, s);
    }, 500);
}

// ══════════════════════════════════════════
//  Volumes
// ══════════════════════════════════════════
function applyVolumes() {
    var vm = window.volumeMusic !== undefined ? window.volumeMusic : 0.5;
    var vs = window.volumeSfx   !== undefined ? window.volumeSfx   : 1.0;
    if (sndAmbience)  sndAmbience.setVolume(vm);
    if (sndPointUp)   sndPointUp.setVolume(vs);
    if (sndPointDown) sndPointDown.setVolume(vs);
    if (sndWin)       sndWin.setVolume(vs);
}

// ══════════════════════════════════════════
//  Clavier
// ══════════════════════════════════════════
function keyPressed() {
    if (!gameRunning) return false;
    if (keyCode === LEFT_ARROW && currentLane > 0)  { currentLane--; targetX = LANES[currentLane]; }
    if (keyCode === RIGHT_ARROW && currentLane < 2) { currentLane++; targetX = LANES[currentLane]; }
    return false;
}

// ══════════════════════════════════════════
//  Contrôles tactiles natifs
// ══════════════════════════════════════════
var _touchStartX = 0;

// Ajouter les listeners au document après le chargement
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTouchControls);
} else {
    initTouchControls();
}

function initTouchControls() {
    var canvasContainer = document.getElementById('canvas-container');
    if (canvasContainer) {
        canvasContainer.addEventListener('touchstart', handleCanvasTouchStart, false);
        canvasContainer.addEventListener('touchend', handleCanvasTouchEnd, false);
    }
}

function handleCanvasTouchStart(e) {
    if (!gameRunning) return;
    e.preventDefault();
    
    if (e.touches && e.touches.length > 0) {
        var touch = e.touches[0];
        var rect = e.target.getBoundingClientRect();
        var x = touch.clientX - rect.left;
        
        _touchStartX = x;
        
        // Tap direct sur zones gauche/droite du canvas
        if (x < CANVAS_W / 3 && currentLane > 0) {
            currentLane--;
            targetX = LANES[currentLane];
        } else if (x > (CANVAS_W * 2 / 3) && currentLane < 2) {
            currentLane++;
            targetX = LANES[currentLane];
        }
    }
}

function handleCanvasTouchEnd(e) {
    if (!gameRunning) return;
    e.preventDefault();
    
    if (e.changedTouches && e.changedTouches.length > 0) {
        var touch = e.changedTouches[0];
        var rect = e.target.getBoundingClientRect();
        var x = touch.clientX - rect.left;
        var diff = x - _touchStartX;
        
        // Swipe avec seuil réduit
        if (abs(diff) > 15) {
            if (diff < 0 && currentLane > 0)      { currentLane--; targetX = LANES[currentLane]; }
            else if (diff > 0 && currentLane < 2) { currentLane++; targetX = LANES[currentLane]; }
        }
    }
}