interface Member {
  username: string;
  display_name: string;
  avatar_url: string;
}

export function loginPage(members: Member[], error?: string, selectedUser?: string): string {
  const selectedMember = selectedUser ? members.find(m => m.username === selectedUser) : null;

  // Lay the members out evenly around a circle (first one at the top), with the
  // club logo in the center. Works for any member count.
  const ringSlots = members.map((member, i) => {
    const angle = (-90 + i * (360 / members.length)) * Math.PI / 180;
    const left = (50 + 36 * Math.cos(angle)).toFixed(2);
    const top = (50 + 36 * Math.sin(angle)).toFixed(2);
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
      <img src="/images/logo.png" alt="Cliffhanger Club" class="login-logo">
      <h1 class="login-title">Cliffhanger Club</h1>
    </div>

    <div class="member-circle">
      <img src="/images/logo.png" alt="Cliffhanger Club" class="member-circle-logo">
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
    });
  </script>
</body>
</html>`;
}
