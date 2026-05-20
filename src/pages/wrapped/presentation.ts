import { User } from '../../auth';
import {
  AnswerWithVoter, BallotQuestion, BallotMember,
  BookLeaderboardEntry, WrappedStats,
} from '../../db-wrapped';

export interface PresentationData {
  user: User;
  isAdmin: boolean;
  year: number;
  stats: WrappedStats;
  questions: BallotQuestion[];
  answers: AnswerWithVoter[];
  members: BallotMember[];
  leaderboard: BookLeaderboardEntry[];
}

export function presentationPage(d: PresentationData): string {
  const slides = renderSlides(d);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${d.year} Wrapped - Cliffhanger Club</title>
  <link rel="icon" type="image/png" href="/images/logo.png">
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <div class="wrapped-stage" id="stage">
    ${slides.map((html, i) => `<section class="wrapped-slide ${i === 0 ? 'is-active' : ''}" data-index="${i}">${html}</section>`).join('')}
  </div>
  <script>
    (function() {
      var slides = Array.prototype.slice.call(document.querySelectorAll('.wrapped-slide'));
      var current = 0;
      function show(i) {
        if (i < 0 || i >= slides.length) return;
        slides[current].classList.remove('is-active');
        slides[i].classList.add('is-active');
        current = i;
      }
      function next() { if (current < slides.length - 1) show(current + 1); }
      function prev() { if (current > 0) show(current - 1); }
      document.getElementById('stage').addEventListener('click', next);
      document.addEventListener('keydown', function(e) {
        if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(); }
        else if (e.key === 'ArrowLeft' || e.key === 'Backspace') { e.preventDefault(); prev(); }
        else if (e.key === 'Escape') { window.location.href = '/'; }
      });
    })();
  </script>
</body>
</html>`;
}

function renderSlides(d: PresentationData): string[] {
  const slides: string[] = [];

  // 1. Intro
  slides.push(`
    <div class="slide-center">
      <div class="ornament">❦</div>
      <h2 class="big-title">Cliffhanger Club</h2>
      <div class="big-year">${d.year}</div>
      <div class="tag">— Year in Review —</div>
    </div>
  `);

  // 2-4. Stats
  slides.push(slideStat('This year we read', d.stats.total_books, 'books, cover to cover',
    d.stats.oldest_year && d.stats.newest_year ? `— from ${d.stats.oldest_year} to ${d.stats.newest_year} —` : ''));
  if (d.stats.oldest_year !== null && d.stats.newest_year !== null) {
    const span = d.stats.newest_year - d.stats.oldest_year;
    slides.push(slideStat('Spanning', span, span === 1 ? 'year of publication history' : 'years of publication history',
      `— ${d.stats.oldest_year} → ${d.stats.newest_year} —`));
  }
  slides.push(slideStat('Across', d.stats.distinct_authors, 'different authors', ''));

  // (Tasks 15-19 will add book-pick, member-pick, quote, leaderboard, and finale slides here.)

  // Outro
  slides.push(`
    <div class="slide-center">
      <div class="ornament">❦</div>
      <div class="big-title">See you in ${d.year + 1}</div>
      <div class="tag">— Cliffhanger Club —</div>
    </div>
  `);

  return slides;
}

function slideStat(label: string, value: number | string, suffix: string, sub: string): string {
  return `
    <div class="slide-stat" style="display:flex;flex-direction:column;justify-content:center;flex:1;">
      <div class="slide-qmeta" style="text-align:center;">${escapeHtml(label)}</div>
      <div class="big">${value}</div>
      <div class="stat-label">${escapeHtml(suffix)}</div>
      ${sub ? `<div class="stat-sub">${escapeHtml(sub)}</div>` : ''}
    </div>
  `;
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function presentationLockedPage(user: User, isAdmin: boolean): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Wrapped - Cliffhanger Club</title>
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
      <a href="/wrapped" class="nav-link active">Wrapped</a>
      ${isAdmin ? '<a href="/admin" class="nav-link">Admin</a>' : ''}
      <div class="nav-user">
        <img src="${user.avatar_url}" alt="${user.display_name}" class="nav-avatar">
        <a href="/logout" class="nav-link">Logout</a>
      </div>
    </div>
  </nav>
  <div class="container">
    <div class="ballot-card-msg">
      <h1>Wrapped is locked</h1>
      <p>The admin will unlock the reveal when the club is ready to watch together.</p>
      <p><a href="/wrapped/ballot">Fill out your ballot →</a></p>
    </div>
  </div>
</body>
</html>`;
}
