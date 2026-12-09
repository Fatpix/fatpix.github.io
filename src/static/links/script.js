/* Fallback locale nel caso data.json non sia raggiungibile */
const DEFAULT_CONFIG = {
  pageTitle: 'Fatpix — Links',
  head3d: {
    enabled: true,
    autoSpeed: 0.004,
    topSpace: 'clamp(3rem, 8vh, 4.5rem)',
    bottomSpace: 'clamp(2.5rem, 7vh, 4rem)'
  },
  links: [
    { title: 'Portfolio', url: 'https://fatpix.github.io', featured: true, enabled: true, cursor: 'OPEN SITE' },
    { title: 'LinkedIn', url: 'https://www.linkedin.com/in/filippo-arpe-a4b229312/', featured: false, enabled: true, cursor: 'CONNECT' },
    { title: 'Instagram', url: 'https://www.instagram.com/fatpix.zip/', featured: false, enabled: true, cursor: 'FOLLOW' },
    { title: 'Behance', url: 'https://www.behance.net/', featured: false, enabled: true, cursor: 'VIEW' },
    { title: 'Email', url: 'mailto:filippoarpe@gmail.com', copyValue: 'filippoarpe@gmail.com', featured: false, enabled: true, cursor: "LET'S TALK" }
  ],
  footer: {
    enabled: true,
    leftText: 'THX',
    rightText: 'FATPIX',
    showLine: true
  }
};

(function init() {
  var headSpeed = 0.004;
  var headInitialized = false;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function applyConfig(cfg) {
    var config = Object.assign({}, DEFAULT_CONFIG, cfg || {});
    var head = Object.assign({}, DEFAULT_CONFIG.head3d, config.head3d || {});
    var footer = Object.assign({}, DEFAULT_CONFIG.footer, config.footer || {});
    var links = Array.isArray(config.links) ? config.links : DEFAULT_CONFIG.links;

    if (config.pageTitle) {
      document.title = config.pageTitle;
    }

    /* ── 1. Sezione Testa 3D ── */
    var mainEl = document.getElementById('contenuto');
    var hero3dEl = document.querySelector('.hero-3d');
    if (mainEl && head.topSpace) {
      mainEl.style.paddingTop = 'calc(env(safe-area-inset-top, 0px) + ' + head.topSpace + ')';
    }
    if (hero3dEl) {
      hero3dEl.style.display = head.enabled === false ? 'none' : '';
      if (head.bottomSpace) {
        hero3dEl.style.marginBottom = head.bottomSpace;
      }
    }
    headSpeed = typeof head.autoSpeed === 'number' && !isNaN(head.autoSpeed) ? head.autoSpeed : 0.004;

    if (head.enabled !== false && !headInitialized) {
      headInitialized = true;
      init3DHead();
    }

    /* ── 2. Lista link compatta ── */
    var grid = document.getElementById('linksGrid');
    if (grid) {
      grid.innerHTML = '';
      var activeLinks = links.filter(function (item) {
        return item && item.enabled !== false;
      });

      activeLinks.forEach(function (item, idx) {
        var num = String(idx + 1).padStart(2, '0');
        var li = document.createElement('li');
        li.className = 'card' + (item.featured ? ' is-featured' : '');

        var url = String(item.url || '#');
        var isMail = url.indexOf('mailto:') === 0;
        var targetAttr = isMail ? '' : ' target="_blank" rel="noopener noreferrer"';
        var copyVal = item.copyValue ? String(item.copyValue).trim() : '';

        li.innerHTML =
          '<a href="' + esc(url) + '" class="card-link" data-cursor="' + esc(item.cursor || 'OPEN ↗') + '"' + targetAttr + '>' +
            '<span class="card-left">' +
              '<span class="card-num">' + num + '</span>' +
              '<span class="card-title">' + esc(item.title || 'Link') + '</span>' +
            '</span>' +
            '<span class="card-arrow" aria-hidden="true">↗</span>' +
          '</a>' +
          (copyVal
            ? '<button type="button" class="copy-btn" data-copy="' + esc(copyVal) + '" aria-label="Copia">COPY</button>'
            : '');

        grid.appendChild(li);
      });

      bindCopyButtons();
    }

    /* ── 3. Footer ── */
    var footerEl = document.querySelector('.footer');
    if (footerEl) {
      footerEl.style.display = footer.enabled === false ? 'none' : '';
      var thxEl = footerEl.querySelector('.footer-thx');
      var lineEl = footerEl.querySelector('.linea-lunga');
      var brandEl = footerEl.querySelector('.footer-brand');
      if (thxEl) thxEl.textContent = footer.leftText != null ? footer.leftText : 'THX';
      if (brandEl) brandEl.textContent = footer.rightText != null ? footer.rightText : 'FATPIX';
      if (lineEl) lineEl.style.display = footer.showLine === false ? 'none' : '';
    }
  }

  /* ── Pulsante copia ── */
  function bindCopyButtons() {
    document.querySelectorAll('.copy-btn').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var text = btn.getAttribute('data-copy');
        if (!text) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            btn.textContent = 'COPIED ✓';
            btn.classList.add('copiato');
            setTimeout(function () {
              btn.textContent = 'COPY';
              btn.classList.remove('copiato');
            }, 1600);
          }).catch(function () {
            window.location.href = 'mailto:' + text;
          });
        } else {
          window.location.href = 'mailto:' + text;
        }
      });
    });
  }

  /* ── Testa 3D (mesh compatta .m3d.gz 790KB + fallback STL) ── */
  function parseCompactM3D(buffer) {
    var view = new DataView(buffer);
    var vertCount = view.getUint32(0, true);
    var triCount = view.getUint32(4, true);
    var minX = view.getFloat32(8, true), maxX = view.getFloat32(12, true);
    var minY = view.getFloat32(16, true), maxY = view.getFloat32(20, true);
    var minZ = view.getFloat32(24, true), maxZ = view.getFloat32(28, true);
    var sx = (maxX - minX) || 1, sy = (maxY - minY) || 1, sz = (maxZ - minZ) || 1;

    var qv = new Uint16Array(buffer, 32, vertCount * 3);
    var verts = new Float32Array(vertCount * 3);
    for (var i = 0; i < vertCount; i++) {
      var j = i * 3;
      verts[j] = minX + (qv[j] / 65535) * sx;
      verts[j + 1] = minY + (qv[j + 1] / 65535) * sy;
      verts[j + 2] = minZ + (qv[j + 2] / 65535) * sz;
    }

    var idxOffset = 32 + vertCount * 6;
    var triIdx = new Uint16Array(buffer, idxOffset, triCount * 3);
    var positions = new Float32Array(triCount * 9);
    for (var t = 0; t < triCount; t++) {
      var ti = t * 3;
      var pi = t * 9;
      var a = triIdx[ti] * 3, b = triIdx[ti + 1] * 3, c = triIdx[ti + 2] * 3;
      positions[pi] = verts[a];     positions[pi + 1] = verts[a + 1]; positions[pi + 2] = verts[a + 2];
      positions[pi + 3] = verts[b]; positions[pi + 4] = verts[b + 1]; positions[pi + 5] = verts[b + 2];
      positions[pi + 6] = verts[c]; positions[pi + 7] = verts[c + 1]; positions[pi + 8] = verts[c + 2];
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.center();
    geom.computeVertexNormals();
    return geom;
  }

  function parseBinarySTL(buffer) {
    var reader = new DataView(buffer);
    var faces = reader.getUint32(80, true);
    var positions = new Float32Array(faces * 3 * 3);
    var normals = new Float32Array(faces * 3 * 3);
    var posOffset = 0;
    var offset = 84;

    for (var face = 0; face < faces; face++) {
      var nx = reader.getFloat32(offset, true);
      var ny = reader.getFloat32(offset + 4, true);
      var nz = reader.getFloat32(offset + 8, true);

      for (var i = 1; i <= 3; i++) {
        var vo = offset + i * 12;
        positions[posOffset] = reader.getFloat32(vo, true);
        positions[posOffset + 1] = reader.getFloat32(vo + 4, true);
        positions[posOffset + 2] = reader.getFloat32(vo + 8, true);

        normals[posOffset] = nx;
        normals[posOffset + 1] = ny;
        normals[posOffset + 2] = nz;
        posOffset += 3;
      }
      offset += 50;
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geom.center();
    geom.computeVertexNormals();
    return geom;
  }

  function init3DHead() {
    var container = document.getElementById('head3dContainer');
    var loading = document.getElementById('head3dLoading');
    if (!container || typeof THREE === 'undefined') {
      if (loading) loading.textContent = '[ 3D N/A ]';
      return;
    }

    var w = container.clientWidth || 256;
    var h = container.clientHeight || 220;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, w / h, 1, 1000);
    camera.position.set(0, 0, 165);

    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    var ambient = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambient);

    var key = new THREE.DirectionalLight(0xffffff, 1.8);
    key.position.set(60, 80, 100);
    scene.add(key);

    var rim = new THREE.DirectionalLight(0xddeeff, 1.5);
    rim.position.set(-60, -40, -80);
    scene.add(rim);

    var redRim = new THREE.PointLight(0xef1111, 1.2, 300);
    redRim.position.set(-80, 20, 40);
    scene.add(redRim);

    var group = new THREE.Group();
    scene.add(group);

    function loadOptimizedHead() {
      if (typeof DecompressionStream !== 'function') {
        return fetch('../chi-sono/moneta_testa.stl').then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.arrayBuffer();
        }).then(parseBinarySTL);
      }
      return fetch('moneta_testa.m3d.gz')
        .then(function (res) {
          if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
          var ds = new DecompressionStream('gzip');
          return new Response(res.body.pipeThrough(ds)).arrayBuffer();
        })
        .then(parseCompactM3D)
        .catch(function () {
          return fetch('../chi-sono/moneta_testa.stl').then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.arrayBuffer();
          }).then(parseBinarySTL);
        });
    }

    loadOptimizedHead()
      .then(function (geometry) {
        var material = new THREE.MeshStandardMaterial({
          color: 0xdedede,
          metalness: 0.88,
          roughness: 0.22
        });
        var mesh = new THREE.Mesh(geometry, material);
        group.add(mesh);
        if (loading) loading.style.opacity = '0';
        updateSize();
      })
      .catch(function (err) {
        console.error('3D loading error:', err);
        if (loading) loading.textContent = '[ 3D N/A ]';
      });

    var isDragging = false;
    var prevX = 0, prevY = 0;
    var velX = 0, velY = 0;
    var rotX = 0, rotY = 0;

    container.addEventListener('pointerdown', function (e) {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      velX = 0;
      velY = 0;
      try { container.setPointerCapture(e.pointerId); } catch (_) {}
    });

    container.addEventListener('pointermove', function (e) {
      if (!isDragging) return;
      var dx = e.clientX - prevX;
      var dy = e.clientY - prevY;
      rotY += dx * 0.0035;
      rotX += dy * 0.0028;
      rotX = Math.max(-0.6, Math.min(0.6, rotX));
      velY = dx * 0.0014;
      velX = dy * 0.0014;
      prevX = e.clientX;
      prevY = e.clientY;
    });

    function endDrag(e) {
      if (!isDragging) return;
      isDragging = false;
      try { container.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    container.addEventListener('pointerup', endDrag);
    container.addEventListener('pointercancel', endDrag);

    function updateSize() {
      if (!container || !renderer || !camera) return;
      var curW = container.clientWidth;
      var curH = container.clientHeight;
      if (curW > 0 && curH > 0) {
        camera.aspect = curW / curH;
        camera.updateProjectionMatrix();
        renderer.setSize(curW, curH);
      }
    }
    window.addEventListener('resize', updateSize);
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(updateSize).observe(container);
    }

    function animate() {
      requestAnimationFrame(animate);
      if (!isDragging) {
        velY += (headSpeed - velY) * 0.04;
        velX *= 0.88;
        rotY += velY;
        rotX += velX;
        rotX = Math.max(-0.6, Math.min(0.6, rotX));
      }
      group.rotation.y = rotY;
      group.rotation.x = rotX;
      renderer.render(scene, camera);
    }
    animate();
  }

  /* ── Custom Cursor Badge (solo desktop) ── */
  var badge = document.getElementById('cursorBadge');
  var hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (badge && hasFinePointer) {
    document.addEventListener('mousemove', function (e) {
      badge.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0) translate(-50%,-50%)';
      var target = e.target.closest('[data-cursor]');
      if (target && !e.target.closest('.copy-btn')) {
        badge.textContent = target.getAttribute('data-cursor') || 'OPEN ↗';
        badge.classList.add('visibile');
      } else {
        badge.classList.remove('visibile');
      }
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      badge.classList.remove('visibile');
    });
  }

  /* ── Caricamento data.json con fallback ── */
  fetch('data.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function (cfg) {
      applyConfig(cfg);
    })
    .catch(function () {
      applyConfig(DEFAULT_CONFIG);
    });
})();
