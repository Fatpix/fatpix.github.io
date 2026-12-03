(function () {
  var mounts = document.querySelectorAll('[data-phone-3d]');
  if (!mounts.length || !window.THREE) return;

  var THREE = window.THREE;
  var PHONE = { w: 0.715, h: 1.496, d: 0.0825, r: 0.118 };
  var FINISHES = ['#6d727b', '#4d525a', '#2c3e57', '#1e2024', '#6d727b'];
  var FINISH_NAMES = ['Silver', 'Titanium', 'Deep Blue', 'Graphite', 'Silver'];
  var FINISH_COLORS = FINISHES.map(function (hex) { return new THREE.Color(hex); });
  var TURNS = FINISHES.length - 1;
  var HOLD = 0.16;

  var ICON_COLORS = [
    ['#5fd3ff', '#1a7bff'],
    ['#ffd36b', '#ff8a1f'],
    ['#7cf29a', '#1fb455'],
    ['#ff8ab0', '#ff2d6f'],
    ['#c3a6ff', '#7b4dff'],
    ['#f5f5f7', '#c9c9ce'],
    ['#6ee7d8', '#0fa5a0'],
    ['#ffb38a', '#ff5f3a'],
    ['#9fb4ff', '#3d5afe'],
    ['#2b2b2e', '#111113'],
    ['#ffe66b', '#f7b500'],
    ['#a6f0ff', '#36b4ff'],
    ['#ff9f9f', '#e53935'],
    ['#d6f56b', '#7cc11f'],
    ['#ffc6f0', '#d65cff'],
    ['#b4c0cc', '#5c6b7a']
  ];

  function expoInOut(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
  }

  function roundedRectPath(w, h, r) {
    var x = -w / 2;
    var y = -h / 2;
    var s = new THREE.Shape();
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function panelGeo(w, h, r) {
    var g = new THREE.ShapeGeometry(roundedRectPath(w, h, r), 32);
    var pos = g.attributes.position;
    var uv = new Float32Array(pos.count * 2);
    for (var i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i) / w + 0.5;
      uv[i * 2 + 1] = pos.getY(i) / h + 0.5;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }

  function blockGeo(w, h, r, depth, bevel) {
    var g = new THREE.ExtrudeGeometry(roundedRectPath(w - bevel * 2, h - bevel * 2, r), {
      depth: Math.max(0.001, depth - bevel * 2),
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 6,
      curveSegments: 40
    });
    g.center();
    return g;
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, rad);
    } else {
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    }
  }

  function createHomeScreenTexture(finish) {
    var W = 600;
    var H = 1300;
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var ctx = c.getContext('2d');
    var tint = new THREE.Color(finish);

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, tint.clone().multiplyScalar(0.42).getStyle());
    bg.addColorStop(0.55, tint.clone().multiplyScalar(0.22).getStyle());
    bg.addColorStop(1, tint.clone().multiplyScalar(0.08).getStyle());
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var blob = ctx.createRadialGradient(420, 420, 0, 420, 420, 420);
    blob.addColorStop(0, 'rgba(255,255,255,0.18)');
    blob.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = blob;
    ctx.fillRect(0, 0, W, H);

    // Status bar
    ctx.fillStyle = '#fff';
    ctx.font = "600 34px -apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif";
    ctx.fillText('10:24', 72, 82);
    for (var bIdx = 0; bIdx < 4; bIdx++) {
      ctx.fillRect(418 + bIdx * 11, 74 - bIdx * 6, 7, 8 + bIdx * 6);
    }
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    drawRoundRect(ctx, 475, 56, 50, 26, 8);
    ctx.stroke();
    drawRoundRect(ctx, 479, 60, 36, 18, 5);
    ctx.fill();

    function drawIcon(x, y, s, i) {
      var pair = ICON_COLORS[i % ICON_COLORS.length];
      var g = ctx.createLinearGradient(x, y, x, y + s);
      g.addColorStop(0, pair[0]);
      g.addColorStop(1, pair[1]);
      ctx.fillStyle = g;
      drawRoundRect(ctx, x, y, s, s, s * 0.24);
      ctx.fill();

      ctx.fillStyle = i % ICON_COLORS.length === 5 ? '#1d1d1f' : '#fff';
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = s * 0.07;
      var cx = x + s / 2;
      var cy = y + s / 2;
      switch (i % 6) {
        case 0:
          ctx.beginPath();
          ctx.arc(cx, cy, s * 0.24, 0, Math.PI * 2);
          ctx.stroke();
          break;
        case 1:
          drawRoundRect(ctx, cx - s * 0.22, cy - s * 0.17, s * 0.44, s * 0.34, s * 0.06);
          ctx.fill();
          break;
        case 2:
          ctx.beginPath();
          ctx.moveTo(cx, cy - s * 0.24);
          ctx.lineTo(cx + s * 0.24, cy + s * 0.2);
          ctx.lineTo(cx - s * 0.24, cy + s * 0.2);
          ctx.closePath();
          ctx.fill();
          break;
        case 3:
          [-1, 0, 1].forEach(function (k) {
            ctx.fillRect(cx - s * 0.2, cy + k * s * 0.13 - s * 0.03, s * 0.4, s * 0.06);
          });
          break;
        case 4:
          ctx.beginPath();
          ctx.arc(cx, cy, s * 0.11, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx, cy, s * 0.26, -0.6, 3.8);
          ctx.stroke();
          break;
        default:
          [-1, 1].forEach(function (kx) {
            [-1, 1].forEach(function (ky) {
              ctx.beginPath();
              ctx.arc(cx + kx * s * 0.12, cy + ky * s * 0.12, s * 0.075, 0, Math.PI * 2);
              ctx.fill();
            });
          });
      }
    }

    var s = 112;
    var gap = (W - 96 - s * 4) / 3;
    for (var row = 0; row < 4; row++) {
      for (var col = 0; col < 4; col++) {
        drawIcon(48 + col * (s + gap), 168 + row * 160, s, row * 4 + col);
      }
    }

    [-1, 0, 1].forEach(function (k) {
      ctx.fillStyle = k === -1 ? '#fff' : 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(W / 2 + k * 22, 1080, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    drawRoundRect(ctx, 26, 1112, W - 52, 150, 54);
    ctx.fill();
    [6, 3, 0, 12].forEach(function (iconIdx, i) {
      drawIcon(48 + i * (s + gap), 1131, s, iconIdx);
    });

    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    tex._srcCanvas = c;
    tex._srcCtx = ctx;
    return tex;
  }

  function applyCustomScreenMedia(screenTex, screenMat, url) {
    var cleanUrl = String(url || '').trim();
    if (!cleanUrl) return;
    var pathNoQuery = cleanUrl.split('?')[0].split('#')[0];
    if (/\.(mp4|webm|mov)$/i.test(pathNoQuery)) {
      var vid = document.createElement('video');
      vid.src = cleanUrl;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.autoplay = true;
      if (/^https?:/i.test(cleanUrl)) vid.crossOrigin = 'anonymous';
      vid.addEventListener('loadeddata', function () {
        var vTex = new THREE.VideoTexture(vid);
        vTex.encoding = THREE.sRGBEncoding;
        screenMat.map = vTex;
        screenMat.needsUpdate = true;
        vid.play().catch(function () {});
      });
      return;
    }
    var c = screenTex._srcCanvas;
    var ctx = screenTex._srcCtx;
    if (!c || !ctx) return;
    var img = new Image();
    if (/^https?:/i.test(cleanUrl)) img.crossOrigin = 'anonymous';
    img.onload = function () {
      var iw = img.naturalWidth || img.width || 600;
      var ih = img.naturalHeight || img.height || 1300;
      if (!iw || !ih) return;
      var scale = Math.max(c.width / iw, c.height / ih);
      var dw = iw * scale;
      var dh = ih * scale;
      ctx.fillStyle = '#0d0d0f';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
      screenTex.needsUpdate = true;
    };
    img.src = cleanUrl;
  }

  function createStudioEnvironment(renderer) {
    var envScene = new THREE.Scene();
    var boxGeo = new THREE.PlaneGeometry(1, 1);

    function addLightformer(intensity, pos, rot, scale) {
      var mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(intensity, intensity, intensity),
        side: THREE.DoubleSide
      });
      var m = new THREE.Mesh(boxGeo, mat);
      m.position.set(pos[0], pos[1], pos[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      m.scale.set(scale[0], scale[1], scale[2]);
      envScene.add(m);
    }

    addLightformer(4.0, [0, 3, 2], null, [6, 1.4, 1]);
    addLightformer(2.5, [-4, 0, 1], [0, Math.PI / 2, 0], [4, 6, 1]);
    addLightformer(3.0, [4, 0.5, -1], [0, -Math.PI / 2, 0], [3, 6, 1]);
    addLightformer(1.5, [0, -3, 1], [-Math.PI / 2, 0, 0], [6, 2, 1]);

    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var target = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    boxGeo.dispose();
    return target;
  }

  function buildPhoneRig(finish, customScreen) {
    var w = PHONE.w;
    var h = PHONE.h;
    var d = PHONE.d;
    var r = PHONE.r;
    var group = new THREE.Group();
    var finishMats = [];

    var metalMat = new THREE.MeshPhysicalMaterial({
      color: finish,
      metalness: 0.9,
      roughness: 0.28,
      clearcoat: 0.3
    });
    metalMat.userData.finish = true;
    finishMats.push(metalMat);

    var backMat = new THREE.MeshPhysicalMaterial({
      color: finish,
      metalness: 0.28,
      roughness: 0.56
    });
    backMat.userData.finish = true;
    finishMats.push(backMat);

    var plateauMat = new THREE.MeshPhysicalMaterial({
      color: finish,
      metalness: 0.3,
      roughness: 0.12,
      clearcoat: 1
    });
    plateauMat.userData.finish = true;
    finishMats.push(plateauMat);

    var geo = {
      body: blockGeo(w, h, r, d, 0.011),
      glass: panelGeo(w - 0.012, h - 0.012, r - 0.006),
      screen: panelGeo(w - 0.042, h - 0.042, r - 0.022),
      island: panelGeo(0.2, 0.058, 0.029),
      back: panelGeo(w - 0.012, h - 0.012, r - 0.006),
      plateau: blockGeo(0.385, 0.405, 0.092, 0.014, 0.006)
    };

    var screenTex = createHomeScreenTexture(finish);

    var bodyMesh = new THREE.Mesh(geo.body, metalMat);
    group.add(bodyMesh);

    var front = d / 2;
    var back = -d / 2;

    var glassMesh = new THREE.Mesh(geo.glass, new THREE.MeshPhysicalMaterial({
      color: '#020202',
      roughness: 0.05,
      clearcoat: 1
    }));
    glassMesh.position.set(0, 0, front + 0.0005);
    group.add(glassMesh);

    var screenMat = new THREE.MeshBasicMaterial({
      map: screenTex,
      toneMapped: false
    });
    if (customScreen) applyCustomScreenMedia(screenTex, screenMat, customScreen);
    var screenMesh = new THREE.Mesh(geo.screen, screenMat);
    screenMesh.position.set(0, 0, front + 0.001);
    group.add(screenMesh);

    var islandMesh = new THREE.Mesh(geo.island, new THREE.MeshBasicMaterial({ color: '#000000' }));
    islandMesh.position.set(0, h / 2 - 0.075, front + 0.0016);
    group.add(islandMesh);

    var backMesh = new THREE.Mesh(geo.back, backMat);
    backMesh.position.set(0, 0, back - 0.0005);
    backMesh.rotation.set(0, Math.PI, 0);
    group.add(backMesh);

    var px = w / 2 - 0.03 - 0.1925;
    var py = h / 2 - 0.03 - 0.2025;
    var plateauGroup = new THREE.Group();
    plateauGroup.position.set(px, py, back - 0.007);
    plateauGroup.add(new THREE.Mesh(geo.plateau, plateauMat));

    var lensShellGeo = new THREE.CylinderGeometry(0.074, 0.074, 0.02, 48);
    var lensGlassGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.002, 48);
    var lensOpticGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.001, 32);
    var lensGlassMat = new THREE.MeshPhysicalMaterial({ color: '#05070b', roughness: 0.03, clearcoat: 1 });
    var lensOpticMat = new THREE.MeshPhysicalMaterial({ color: '#1c2c4a', metalness: 0.5, roughness: 0.08 });

    [
      [0.088, 0.093],
      [0.088, -0.093],
      [-0.088, 0]
    ].forEach(function (pair) {
      var lg = new THREE.Group();
      lg.position.set(pair[0], pair[1], -0.016);
      lg.rotation.set(Math.PI / 2, 0, 0);

      lg.add(new THREE.Mesh(lensShellGeo, metalMat));

      var m2 = new THREE.Mesh(lensGlassGeo, lensGlassMat);
      m2.position.set(0, -0.0105, 0);
      lg.add(m2);

      var m3 = new THREE.Mesh(lensOpticGeo, lensOpticMat);
      m3.position.set(0, -0.0118, 0);
      lg.add(m3);

      plateauGroup.add(lg);
    });

    var flash = new THREE.Mesh(new THREE.CircleGeometry(0.022, 32), new THREE.MeshBasicMaterial({ color: '#f3ead2' }));
    flash.position.set(-0.092, 0.122, -0.0075);
    flash.rotation.set(0, Math.PI, 0);
    plateauGroup.add(flash);

    var lidar = new THREE.Mesh(new THREE.CircleGeometry(0.018, 32), new THREE.MeshBasicMaterial({ color: '#0b0b0d' }));
    lidar.position.set(-0.092, -0.122, -0.0075);
    lidar.rotation.set(0, Math.PI, 0);
    plateauGroup.add(lidar);

    group.add(plateauGroup);

    var cameraBtnMat = new THREE.MeshPhysicalMaterial({
      color: '#2a2a2c',
      metalness: 0.85,
      roughness: 0.3
    });
    [
      { x: -w / 2 - 0.0025, y: 0.47, len: 0.055, finish: true },
      { x: -w / 2 - 0.0025, y: 0.34, len: 0.1, finish: true },
      { x: -w / 2 - 0.0025, y: 0.21, len: 0.1, finish: true },
      { x: w / 2 + 0.0025, y: 0.3, len: 0.16, finish: true },
      { x: w / 2 + 0.0015, y: -0.16, len: 0.085, finish: false }
    ].forEach(function (b) {
      var bm = new THREE.Mesh(
        new THREE.BoxGeometry(0.01, b.len, 0.028),
        b.finish ? metalMat : cameraBtnMat
      );
      bm.position.set(b.x, b.y, 0);
      group.add(bm);
    });

    return {
      group: group,
      finishMats: finishMats
    };
  }

  function buildTicksSvg() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '-1 -1 618 618');
    svg.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 180; i++) {
      var a = (i / 180) * Math.PI * 2 - Math.PI / 2;
      var c = Math.cos(a);
      var s = Math.sin(a);
      var line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', (308 + c * 296).toFixed(2));
      line.setAttribute('y1', (308 + s * 296).toFixed(2));
      line.setAttribute('x2', (308 + c * 308).toFixed(2));
      line.setAttribute('y2', (308 + s * 308).toFixed(2));
      line.setAttribute('stroke', 'currentColor');
      line.setAttribute('stroke-width', '1.4');
      svg.appendChild(line);
    }
    return svg;
  }

  mounts.forEach(function (mount) {
    var thumbFrac = 1 / (TURNS + 1);
    mount.innerHTML =
      '<div class="phone-3d-scroller" data-phone-scroller>' +
        '<div class="phone-3d-runway" style="height:' + ((TURNS + 1) * 100) + 'cqh;">' +
          '<div class="phone-3d-sticky" data-phone-stage style="--p:0;">' +
            '<div class="phone-3d-finish" data-phone-finish>' +
              '<span class="phone-3d-swatch" data-phone-swatch></span>' +
              '<span data-phone-label>' + FINISH_NAMES[0] + '</span>' +
            '</div>' +
            '<div class="phone-3d-track-hit" data-phone-scrollbar role="slider" aria-label="Scroll 3D turnaround" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">' +
              '<div class="phone-3d-track">' +
                '<div class="phone-3d-thumb" style="height:' + (thumbFrac * 100) + '%;top:calc(var(--p) * ' + (100 - thumbFrac * 100) + '%);"></div>' +
              '</div>' +
            '</div>' +
            '<div class="phone-3d-ring-box">' +
              '<div class="phone-3d-ring-base" data-ring-base></div>' +
              '<div class="phone-3d-ring-fill" data-ring-fill></div>' +
              '<div class="phone-3d-orb" data-phone-orb></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    mount.querySelector('[data-ring-base]').appendChild(buildTicksSvg());
    mount.querySelector('[data-ring-fill]').appendChild(buildTicksSvg());

    var scroller = mount.querySelector('[data-phone-scroller]');
    var runway = mount.querySelector('.phone-3d-runway');
    var stage = mount.querySelector('[data-phone-stage]');
    var scrollbar = mount.querySelector('[data-phone-scrollbar]');
    var orb = mount.querySelector('[data-phone-orb]');
    var finishSwatch = mount.querySelector('[data-phone-swatch]');
    var finishLabel = mount.querySelector('[data-phone-label]');
    var dimBadge = mount.closest('.figma-frame') && mount.closest('.figma-frame').querySelector('[data-frame-dims]');

    var progress = 0;
    var smooth = 0;
    var drag = { active: false, x: 0, y: 0 };
    var start = { px: 0, py: 0, x: 0, y: 0 };
    var offset = { x: 0, y: 0 };
    var grabOffset = null;
    var mob = {
      dragging: false,
      prevX: 0,
      prevY: 0,
      velY: 0.008,
      velX: 0,
      rotY: -0.45,
      rotX: 0.06,
      autoSpeed: 0.008
    };

    function isMobileMode() {
      return window.innerWidth <= 704;
    }

    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    orb.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var envRT = createStudioEnvironment(renderer);
    scene.environment = envRT.texture;
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    var keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(2, 3, 4);
    scene.add(keyLight);

    var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
    camera.position.set(0, 0, 4.4);

    var screenSrc = (mount.getAttribute('data-phone-screen') || '').trim();
    var rig = buildPhoneRig(FINISHES[0], screenSrc);
    scene.add(rig.group);

    function resize() {
      var scrollerH = scroller.clientHeight || (isMobileMode() ? 440 : 500);
      if (stage) stage.style.height = scrollerH + 'px';
      if (runway) {
        if (isMobileMode()) {
          runway.style.height = scrollerH + 'px';
          scroller.scrollTop = 0;
        } else {
          runway.style.height = ((TURNS + 1) * scrollerH) + 'px';
        }
      }
      var w = orb.clientWidth || 320;
      var h = orb.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }

    function updateProgress(p) {
      progress = THREE.MathUtils.clamp(p, 0, 1);
      stage.style.setProperty('--p', progress.toFixed(4));
      scrollbar.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
    }

    function scrubTo(clientY, grabOff) {
      var r = scrollbar.getBoundingClientRect();
      var travel = r.height * (1 - thumbFrac);
      var p = travel > 0 ? THREE.MathUtils.clamp((clientY - r.top - grabOff) / travel, 0, 1) : 0;
      var maxScroll = scroller.scrollHeight - scroller.clientHeight;
      scroller.scrollTop = p * maxScroll;
      updateProgress(p);
    }

    scroller.addEventListener('scroll', function () {
      var max = scroller.scrollHeight - scroller.clientHeight;
      updateProgress(max > 0 ? scroller.scrollTop / max : 0);
    }, { passive: true });

    scrollbar.addEventListener('pointerdown', function (e) {
      scrollbar.setPointerCapture(e.pointerId);
      var r = scrollbar.getBoundingClientRect();
      var thumbH = r.height * thumbFrac;
      var thumbTop = progress * (r.height - thumbH);
      var y = e.clientY - r.top;
      grabOffset = (y >= thumbTop && y <= thumbTop + thumbH) ? (y - thumbTop) : (thumbH / 2);
      scrubTo(e.clientY, grabOffset);
    });
    scrollbar.addEventListener('pointermove', function (e) {
      if (grabOffset === null) return;
      scrubTo(e.clientY, grabOffset);
    });
    scrollbar.addEventListener('pointerup', function () { grabOffset = null; });
    scrollbar.addEventListener('pointercancel', function () { grabOffset = null; });

    scrollbar.addEventListener('keydown', function (e) {
      var step = 0.08;
      var next = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = Math.min(1, progress + step);
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = Math.max(0, progress - step);
      if (next !== null) {
        e.preventDefault();
        var maxScroll = scroller.scrollHeight - scroller.clientHeight;
        scroller.scrollTop = next * maxScroll;
        updateProgress(next);
      }
    });

    orb.addEventListener('pointerdown', function (e) {
      orb.setPointerCapture(e.pointerId);
      if (isMobileMode()) {
        mob.dragging = true;
        mob.prevX = e.clientX;
        mob.prevY = e.clientY;
        mob.velX = 0;
        mob.velY = 0;
        return;
      }
      drag.active = true;
      start = { px: e.clientX, py: e.clientY, x: drag.x, y: drag.y };
    });
    orb.addEventListener('pointermove', function (e) {
      if (isMobileMode()) {
        if (!mob.dragging) return;
        var dx = e.clientX - mob.prevX;
        var dy = e.clientY - mob.prevY;
        mob.rotY += dx * 0.0085;
        mob.rotX = THREE.MathUtils.clamp(mob.rotX + dy * 0.005, -0.6, 0.6);
        mob.velY = dx * 0.0028;
        mob.velX = dy * 0.0018;
        mob.prevX = e.clientX;
        mob.prevY = e.clientY;
        return;
      }
      if (!drag.active) return;
      drag.x = start.x + (e.clientX - start.px) * 0.01;
      drag.y = THREE.MathUtils.clamp(start.y + (e.clientY - start.py) * 0.006, -0.6, 0.6);
    });
    function releaseDrag(e) {
      mob.dragging = false;
      drag = { active: false, x: 0, y: 0 };
      if (e && e.pointerId !== undefined) {
        try { orb.releasePointerCapture(e.pointerId); } catch (_) {}
      }
    }
    orb.addEventListener('pointerup', releaseDrag);
    orb.addEventListener('pointercancel', releaseDrag);

    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe(orb);
    }
    window.addEventListener('resize', resize, { passive: true });
    resize();

    var tint = new THREE.Color();
    var clock = new THREE.Clock();
    var isVisible = true;
    var rafId = null;

    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          isVisible = entry.isIntersecting;
          if (isVisible && !rafId) {
            clock.getDelta();
            rafId = requestAnimationFrame(render);
          }
        });
      }, { threshold: 0.01 });
      io.observe(mount);
    }

    function render() {
      rafId = null;
      if (!isVisible) return;
      var dt = Math.min(clock.getDelta(), 0.05);
      var elapsed = clock.elapsedTime;

      if (isMobileMode()) {
        var dtScale = (dt * 60) || 1;
        if (!mob.dragging) {
          mob.velY += (mob.autoSpeed - mob.velY) * Math.min(1, 0.04 * dtScale);
          mob.velX *= Math.pow(0.88, dtScale);
          mob.rotY += mob.velY * dtScale;
          mob.rotX = THREE.MathUtils.clamp(mob.rotX + mob.velX * dtScale, -0.6, 0.6);
        }
        rig.group.rotation.y = mob.rotY;
        rig.group.rotation.x = mob.rotX;
        rig.group.scale.set(1, 1, 1);
        rig.group.position.y = Math.sin(elapsed * 0.8) * 0.012;

        var normTurns = (((mob.rotY + 0.45) / (Math.PI * 2)) % TURNS + TURNS) % TURNS;
        var mobP = normTurns / TURNS;
        var mi = Math.min(TURNS - 1, Math.floor(normTurns));
        var mfrac = normTurns - mi;
        stage.style.setProperty('--p', mobP.toFixed(4));
        tint.copy(FINISH_COLORS[mi]).lerp(FINISH_COLORS[mi + 1], mfrac);
        for (var mk = 0; mk < rig.finishMats.length; mk++) {
          rig.finishMats[mk].color.copy(tint);
        }
        if (finishSwatch && finishLabel) {
          var mobIdx = Math.min(FINISHES.length - 1, Math.round(normTurns));
          finishSwatch.style.backgroundColor = '#' + tint.getHexString();
          finishLabel.textContent = FINISH_NAMES[mobIdx] + ' · ' + Math.round(normTurns * 360) + '°';
        }
        if (dimBadge && orb.clientWidth > 0) {
          dimBadge.textContent = Math.round(mount.offsetWidth) + ' × ' + Math.round(mount.offsetHeight);
        }
        renderer.render(scene, camera);
        rafId = requestAnimationFrame(render);
        return;
      }

      var follow = drag.active ? 12 : 4;
      offset.x = THREE.MathUtils.damp(offset.x, drag.x, follow, dt);
      offset.y = THREE.MathUtils.damp(offset.y, drag.y, follow, dt);
      smooth = THREE.MathUtils.damp(smooth, progress, 6, dt);

      var x = smooth * TURNS;
      var i = Math.min(TURNS - 1, Math.floor(x));
      var local = THREE.MathUtils.clamp((x - i - HOLD) / (1 - 2 * HOLD), 0, 1);
      var e = expoInOut(local);
      var turn = i + e;

      rig.group.rotation.y = -0.45 + turn * Math.PI * 2 + offset.x + Math.sin(elapsed * 0.6) * 0.03;
      rig.group.rotation.x = 0.06 + offset.y + Math.sin(turn * Math.PI * 2) * 0.08;
      var s = 1 - 0.07 * Math.sin(e * Math.PI);
      rig.group.scale.set(s, s, s);
      rig.group.position.y = Math.sin(elapsed * 0.8) * 0.012;

      tint.copy(FINISH_COLORS[i]).lerp(FINISH_COLORS[i + 1], e);
      for (var mIdx = 0; mIdx < rig.finishMats.length; mIdx++) {
        rig.finishMats[mIdx].color.copy(tint);
      }

      if (finishSwatch && finishLabel) {
        var activeFinishIdx = Math.min(FINISHES.length - 1, Math.round(smooth * TURNS));
        finishSwatch.style.backgroundColor = '#' + tint.getHexString();
        finishLabel.textContent = FINISH_NAMES[activeFinishIdx] + ' · ' + Math.round(smooth * 360 * TURNS) + '°';
      }
      if (dimBadge && orb.clientWidth > 0) {
        dimBadge.textContent = Math.round(mount.offsetWidth) + ' × ' + Math.round(mount.offsetHeight);
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(render);
    }

    rafId = requestAnimationFrame(render);
  });
})();
