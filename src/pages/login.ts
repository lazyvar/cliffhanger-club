interface Member {
  username: string;
  display_name: string;
  avatar_url: string;
}

export function loginPage(members: Member[], error?: string, selectedUser?: string): string {
  const selectedMember = selectedUser ? members.find(m => m.username === selectedUser) : null;

  // Lay the members out evenly around a circle (first one at the top).
  // Works for any member count.
  const ringSlots = members.map((member, i) => {
    const angle = (-90 + i * (360 / members.length)) * Math.PI / 180;
    const left = (50 + 30 * Math.cos(angle)).toFixed(2);
    const top = (50 + 30 * Math.sin(angle)).toFixed(2);
    return `
        <button type="button" class="member-slot" style="left:${left}%;top:${top}%" onclick="selectMember('${member.username}')" aria-label="${member.display_name}">
          <img src="${member.avatar_url}" alt="${member.display_name}" class="member-avatar">
        </button>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cliffhanger Club</title>
  <meta name="description" content="It's book club yo">
  <link rel="icon" type="image/png" href="/images/logo.png">
  <link rel="stylesheet" href="/styles.css">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Cliffhanger Club">
  <meta property="og:title" content="Cliffhanger Club">
  <meta property="og:description" content="It's book club yo">
  <meta property="og:image" content="https://cliffhanger.club/images/logo.png">
  <meta property="og:url" content="https://cliffhanger.club/">

  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="Cliffhanger Club">
  <meta name="twitter:description" content="It's book club yo">
  <meta name="twitter:image" content="https://cliffhanger.club/images/logo.png">
</head>
<body>
  <div class="login-page">
    <div class="login-header">
      <h1 class="login-title">Cliffhanger Club</h1>
    </div>

    <div class="member-circle">
      <div class="member-slot member-slot--logo" aria-hidden="true">
        <img src="/images/logo.png" alt="" class="member-avatar">
      </div>
      ${ringSlots}
    </div>
  </div>

  ${selectedMember ? `
  <div class="modal-overlay" onclick="closeModal(event)">
    <div class="modal" onclick="event.stopPropagation()">
      <div class="modal-header">
        <img src="${selectedMember.avatar_url}" alt="${selectedMember.display_name}" class="modal-avatar">
        <div>
          <div class="modal-title">Welcome back, ${selectedMember.display_name}</div>
          <div class="modal-subtitle">Enter your password to continue</div>
        </div>
      </div>

      ${error ? `<div class="error">${error}</div>` : ''}

      <form method="POST" action="/login">
        <input type="hidden" name="username" value="${selectedMember.username}">
        <div class="form-group">
          <label for="password">Password</label>
          <input type="password" id="password" name="password" required autofocus placeholder="Enter your password">
        </div>

        <div class="btn-group">
          <button type="button" class="btn btn-secondary" onclick="window.location.href='/login'">Back</button>
          <button type="submit" class="btn btn-primary" style="flex: 1">Sign In</button>
        </div>
      </form>
    </div>
  </div>
  ` : ''}

  <script>
    function selectMember(username) {
      window.location.href = '/login?user=' + username;
    }

    function closeModal(event) {
      if (event.target.classList.contains('modal-overlay')) {
        window.location.href = '/login';
      }
    }

    // Focus password field if modal is open
    document.addEventListener('DOMContentLoaded', function() {
      const passwordInput = document.getElementById('password');
      if (passwordInput) {
        passwordInput.focus();
      }
      startFloating();
    });

    // Let the member avatars drift around the arena, bouncing off the walls
    // and off each other. Pointer-friendly: tapping still selects a member.
    function startFloating() {
      const arena = document.querySelector('.member-circle');
      if (!arena) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      const slots = Array.from(arena.querySelectorAll('.member-slot'));
      if (!slots.length) return;

      const aw = arena.clientWidth, ah = arena.clientHeight;
      const cx = aw / 2, cy = ah / 2;
      // Seed everyone in a tight cluster near the center, then let them drift out.
      // On desktop the arena is the full viewport, so cluster them tighter to
      // start more in the center rather than scattered across a wide screen.
      const isDesktop = aw > 768;
      const seedRadius = Math.min(aw, ah) * (isDesktop ? 0.10 : 0.16);
      const n = slots.length;
      const bodies = slots.map(function(el, i) {
        const radius = el.getBoundingClientRect().width / 2;
        const ringAngle = (-90 + i * (360 / n)) * Math.PI / 180;
        const x = cx + Math.cos(ringAngle) * seedRadius;
        const y = cy + Math.sin(ringAngle) * seedRadius;
        const dir = Math.random() * Math.PI * 2;
        const speed = 1.8 + Math.random() * 1.8;
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        return {
          el: el,
          radius: radius,
          x: x,
          y: y,
          vx: Math.cos(dir) * speed,
          vy: Math.sin(dir) * speed
        };
      });

      let W = arena.clientWidth;
      let H = arena.clientHeight;
      window.addEventListener('resize', function() {
        W = arena.clientWidth;
        H = arena.clientHeight;
      });

      // Squash-and-stretch an avatar (restarts the keyframe on repeat hits).
      function popSlot(el) {
        el.classList.remove('pop');
        void el.offsetWidth;
        el.classList.add('pop');
      }
      slots.forEach(function(el) {
        el.addEventListener('animationend', function(e) {
          if (e.animationName === 'member-pop') el.classList.remove('pop');
        });
      });

      // Sparkle ring + a few flung dots at a collision point.
      function burst(x, y) {
        const ring = document.createElement('span');
        ring.className = 'spark spark-ring';
        ring.style.left = x + 'px';
        ring.style.top = y + 'px';
        arena.appendChild(ring);
        ring.addEventListener('animationend', function() { ring.remove(); });
        for (let k = 0; k < 6; k++) {
          const dot = document.createElement('span');
          dot.className = 'spark spark-dot';
          const a = (k / 6) * Math.PI * 2 + Math.random();
          const dist = 20 + Math.random() * 18;
          dot.style.left = x + 'px';
          dot.style.top = y + 'px';
          dot.style.setProperty('--dx', (Math.cos(a) * dist).toFixed(1) + 'px');
          dot.style.setProperty('--dy', (Math.sin(a) * dist).toFixed(1) + 'px');
          arena.appendChild(dot);
          dot.addEventListener('animationend', function() { dot.remove(); });
        }
      }

      function step() {
        // Move + bounce off walls
        for (let i = 0; i < bodies.length; i++) {
          const b = bodies[i];
          b.x += b.vx;
          b.y += b.vy;
          if (b.x < b.radius) { b.x = b.radius; b.vx = Math.abs(b.vx); }
          else if (b.x > W - b.radius) { b.x = W - b.radius; b.vx = -Math.abs(b.vx); }
          if (b.y < b.radius) { b.y = b.radius; b.vy = Math.abs(b.vy); }
          else if (b.y > H - b.radius) { b.y = H - b.radius; b.vy = -Math.abs(b.vy); }
        }

        // Bounce avatars off each other (equal-mass elastic)
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i], c = bodies[j];
            const dx = c.x - a.x, dy = c.y - a.y;
            const minDist = a.radius + c.radius;
            const distSq = dx * dx + dy * dy;
            if (distSq > 0 && distSq < minDist * minDist) {
              const dist = Math.sqrt(distSq);
              const nx = dx / dist, ny = dy / dist;
              const overlap = (minDist - dist) / 2;
              a.x -= nx * overlap; a.y -= ny * overlap;
              c.x += nx * overlap; c.y += ny * overlap;
              const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
              if (rel < 0) {
                a.vx += rel * nx; a.vy += rel * ny;
                c.vx -= rel * nx; c.vy -= rel * ny;
                popSlot(a.el); popSlot(c.el);
                burst(a.x + nx * a.radius, a.y + ny * a.radius);
              }
            }
          }
        }

        for (let i = 0; i < bodies.length; i++) {
          const b = bodies[i];
          b.el.style.left = b.x + 'px';
          b.el.style.top = b.y + 'px';
        }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
  </script>
</body>
</html>`;
}
