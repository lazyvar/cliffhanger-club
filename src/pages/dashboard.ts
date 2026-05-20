import { User } from '../auth';

interface DashboardProps {
  user: User;
  isAdmin: boolean;
  wrappedUnlocked: boolean;
}

export function dashboardPage({ user, isAdmin, wrappedUnlocked }: DashboardProps): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dashboard - Cliffhanger Club</title>
  <link rel="icon" type="image/png" href="/images/logo.png">
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <nav class="navbar">
    <a href="/" class="nav-brand">
      <img src="/images/logo.png" alt="Cliffhanger Club" class="nav-logo">
    </a>
    <div class="nav-links">
      <a href="/" class="nav-link active">Home</a>
      <a href="/books" class="nav-link">Books</a>
      <a href="/wrapped" class="nav-link">Wrapped</a>
      ${isAdmin ? '<a href="/admin" class="nav-link">Admin</a>' : ''}
      <div class="nav-user">
        <img src="${user.avatar_url}" alt="${user.display_name}" class="nav-avatar">
        <a href="/logout" class="nav-link">Logout</a>
      </div>
    </div>
  </nav>

  <div class="container">
    <div class="page-header">
      <h1>Welcome back, ${user.display_name}!</h1>
      <p>What would you like to do today?</p>
    </div>

    <div class="dashboard-grid">
      <a href="/books" class="feature-card">
        <div class="feature-icon">📖</div>
        <div class="feature-title">Our Books</div>
        <div class="feature-desc">Browse the books we've read and are planning to read together.</div>
        <span class="feature-badge">Browse</span>
      </a>

      <a href="/wrapped/ballot" class="feature-card">
        <div class="feature-icon">📋</div>
        <div class="feature-title">Wrapped Ballot</div>
        <div class="feature-desc">Vote on this year's superlatives and rate every book we read.</div>
        <span class="feature-badge">Fill out</span>
      </a>

      <a href="/wrapped" class="feature-card">
        <div class="feature-icon">🎬</div>
        <div class="feature-title">2024 Wrapped</div>
        <div class="feature-desc">${wrappedUnlocked ? 'The reveal is live — open on a laptop for the full effect.' : 'The group reveal will be unlocked when the club is ready.'}</div>
        <span class="feature-badge ${wrappedUnlocked ? '' : 'locked'}">${wrappedUnlocked ? 'Watch' : 'Coming Soon'}</span>
      </a>

      ${isAdmin ? `
      <a href="/admin/wrapped" class="feature-card">
        <div class="feature-icon">⚙️</div>
        <div class="feature-title">Wrapped Admin</div>
        <div class="feature-desc">Manage the year, open the ballot, and unlock the reveal.</div>
        <span class="feature-badge">Manage</span>
      </a>
      ` : ''}
    </div>
  </div>
</body>
</html>`;
}
