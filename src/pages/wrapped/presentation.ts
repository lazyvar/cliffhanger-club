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
  // Placeholder list — Tasks 14-19 replace this with real intro/stat/reveal/etc.
  const slides: string[] = [];
  slides.push(`<div class="slide-center"><div class="ornament">❦</div><h2 class="big-title">Cliffhanger Club</h2><div class="big-year">${d.year}</div><div class="tag">Year in Review</div></div>`);
  slides.push(`<div class="slide-center"><div class="big-title">… more slides coming …</div></div>`);
  slides.push(`<div class="slide-center"><div class="ornament">❦</div><div class="big-title">See you in ${d.year + 1}</div><div class="tag">— Cliffhanger Club —</div></div>`);
  return slides;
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
