// Generates character portraits as Canvas textures for use in Phaser scenes.
// Call once from BootScene (or any scene before first use).

const PortraitGenerator = {

  createAll(scene) {
    this.createRina(scene);
  },

  createRina(scene) {
    const W = 96, H = 128;
    const canvas = document.createElement('canvas');
    canvas.width  = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#1a2233';
    ctx.fillRect(0, 0, W, H);

    // Subtle wall texture — vertical lines
    ctx.strokeStyle = 'rgba(46,64,87,0.25)';
    ctx.lineWidth = 1;
    for (let x = 8; x < W; x += 12) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }

    // ── Hair (dark, swept back) ────────────────────────────
    ctx.fillStyle = '#1c1008';
    // Main hair mass behind head
    ctx.beginPath();
    ctx.ellipse(48, 36, 26, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    // Side wisps
    ctx.fillRect(22, 28, 8, 20);
    ctx.fillRect(66, 28, 8, 20);
    // Top forelock
    ctx.beginPath();
    ctx.moveTo(38, 18); ctx.lineTo(48, 10); ctx.lineTo(58, 18);
    ctx.fill();

    // ── Neck ──────────────────────────────────────────────
    ctx.fillStyle = '#c9a882';
    ctx.fillRect(42, 62, 12, 16);

    // ── Face ──────────────────────────────────────────────
    ctx.fillStyle = '#d4b896';
    ctx.beginPath();
    ctx.ellipse(48, 44, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // ── Cheek shadow ──────────────────────────────────────
    ctx.fillStyle = 'rgba(180,130,100,0.3)';
    ctx.beginPath(); ctx.ellipse(36, 50, 6, 5, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(60, 50, 6, 5,  0.3, 0, Math.PI * 2); ctx.fill();

    // ── Eyes ──────────────────────────────────────────────
    // Eyebrows
    ctx.fillStyle = '#3a2010';
    ctx.fillRect(36, 36, 10, 2);
    ctx.fillRect(50, 36, 10, 2);
    // Eye whites
    ctx.fillStyle = '#e8e0d8';
    ctx.fillRect(37, 40, 8, 5);
    ctx.fillRect(51, 40, 8, 5);
    // Irises (amber)
    ctx.fillStyle = '#c4821a';
    ctx.fillRect(39, 41, 4, 4);
    ctx.fillRect(53, 41, 4, 4);
    // Pupils
    ctx.fillStyle = '#0d0906';
    ctx.fillRect(40, 42, 2, 2);
    ctx.fillRect(54, 42, 2, 2);
    // Eyelid lines
    ctx.strokeStyle = '#3a2010';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(37, 40, 8, 5);
    ctx.strokeRect(51, 40, 8, 5);

    // ── Nose ──────────────────────────────────────────────
    ctx.fillStyle = 'rgba(160,110,80,0.5)';
    ctx.fillRect(46, 49, 4, 3);
    ctx.fillRect(44, 51, 2, 2);
    ctx.fillRect(50, 51, 2, 2);

    // ── Mouth ─────────────────────────────────────────────
    // Lips — neutral, slightly pursed
    ctx.fillStyle = '#b07060';
    ctx.fillRect(40, 57, 16, 3);
    ctx.fillStyle = '#c88070';
    ctx.fillRect(41, 55, 14, 3);
    // Mouth line
    ctx.fillStyle = '#7a4030';
    ctx.fillRect(42, 57, 12, 1);

    // ── Uniform collar + shoulders ────────────────────────
    // Dark jacket
    ctx.fillStyle = '#0f1822';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, 88);
    ctx.lineTo(28, 78);
    ctx.lineTo(36, 76);
    ctx.lineTo(48, 80);
    ctx.lineTo(60, 76);
    ctx.lineTo(68, 78);
    ctx.lineTo(W, 88);
    ctx.lineTo(W, H);
    ctx.fill();

    // Collar flaps
    ctx.fillStyle = '#162030';
    ctx.beginPath();
    ctx.moveTo(36, 76); ctx.lineTo(48, 90); ctx.lineTo(30, 88); ctx.lineTo(22, 80); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(60, 76); ctx.lineTo(48, 90); ctx.lineTo(66, 88); ctx.lineTo(74, 80); ctx.fill();

    // Collar trim (thin gold line)
    ctx.strokeStyle = '#c4921a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(22, 80); ctx.lineTo(36, 76); ctx.lineTo(48, 90); ctx.lineTo(60, 76); ctx.lineTo(74, 80);
    ctx.stroke();

    // Shoulder details
    ctx.fillStyle = '#1e2e42';
    ctx.fillRect(0, 88, 22, H - 88);
    ctx.fillRect(74, 88, W - 74, H - 88);

    // ── Small badge / pin ─────────────────────────────────
    ctx.fillStyle = '#c4921a';
    ctx.fillRect(62, 84, 5, 5);
    ctx.strokeStyle = '#e8a838';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(62, 84, 5, 5);

    // ── Ambient glow (bottom center — desk lamp light) ────
    const grad = ctx.createRadialGradient(48, H, 0, 48, H, 60);
    grad.addColorStop(0, 'rgba(232,168,56,0.08)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // ── Border ────────────────────────────────────────────
    ctx.strokeStyle = '#2e4057';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);

    scene.textures.addCanvas('portrait_rina', canvas);
  }
};
