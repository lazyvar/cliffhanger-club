import { User } from '../../auth';
import { SubmissionStatus } from '../../db-wrapped';

export function wrappedAdminPage(
  user: User,
  year: number,
  ballotOpen: boolean,
  revealUnlocked: boolean,
  status: SubmissionStatus[],
): string {
  const submittedCount = status.filter(s => s.submitted).length;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Wrapped Admin - Cliffhanger Club</title>
  <link rel="icon" type="image/png" href="/images/logo.png">
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <nav class="navbar">
    <a href="/" class="nav-brand">
      <img src="/images/logo.png" alt="Cliffhanger Club" class="nav-logo">
    </a>
    <div class="nav-links">
      <a href="/" class="nav-link">Home</a>
      <a href="/books" class="nav-link">Books</a>
      <a href="/wrapped" class="nav-link">Wrapped</a>
      <a href="/admin" class="nav-link active">Admin</a>
      <div class="nav-user">
        <img src="${user.avatar_url}" alt="${user.display_name}" class="nav-avatar">
        <a href="/logout" class="nav-link">Logout</a>
      </div>
    </div>
  </nav>

  <div class="container">
    <div class="page-header">
      <h1>Wrapped Admin</h1>
      <p>Year ${year} · ${submittedCount} of ${status.length} submitted</p>
    </div>

    <div class="wrapped-admin-grid">

      <div class="wrapped-admin-card">
        <h3>Year</h3>
        <form method="post" action="/admin/wrapped/year">
          <input type="number" name="year" value="${year}" min="2020" max="2100" required>
          <button type="submit" class="btn btn-primary">Set year</button>
        </form>
      </div>

      <div class="wrapped-admin-card">
        <h3>Ballot</h3>
        <p>${ballotOpen ? '🟢 Open — members can fill out.' : '🔴 Closed — members see "not open yet".'}</p>
        <form method="post" action="/admin/wrapped/ballot-open">
          <input type="hidden" name="open" value="${ballotOpen ? 'false' : 'true'}">
          <button type="submit" class="btn ${ballotOpen ? 'btn-danger' : 'btn-success'}">
            ${ballotOpen ? 'Close ballot' : 'Open ballot'}
          </button>
        </form>
      </div>

      <div class="wrapped-admin-card">
        <h3>Reveal</h3>
        <p>${revealUnlocked ? '🟢 Unlocked — anyone can view the presentation.' : '🔴 Locked — /wrapped shows the "coming soon" page.'}</p>
        <form method="post" action="/admin/wrapped/reveal">
          <input type="hidden" name="unlocked" value="${revealUnlocked ? 'false' : 'true'}">
          <button type="submit" class="btn ${revealUnlocked ? 'btn-danger' : 'btn-success'}">
            ${revealUnlocked ? 'Lock reveal' : 'Unlock reveal'}
          </button>
        </form>
      </div>

      <div class="wrapped-admin-card">
        <h3>Submissions</h3>
        <div class="wrapped-admin-status">
          ${status.map(s => `
            <div class="row">
              <img src="${s.avatar_url}" alt="${s.display_name}">
              <span>${s.display_name}</span>
              <span class="pill ${s.submitted ? 'done' : 'pending'}">${s.submitted ? 'submitted' : 'pending'}</span>
            </div>
          `).join('')}
        </div>
      </div>

    </div>
  </div>
</body>
</html>`;
}
