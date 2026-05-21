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
  <div class="wrapped-mobile-notice" id="mobile-notice">
    <h2>This is the group reveal</h2>
    <p>It's designed for desktop — open this URL on a laptop and project for the whole club.</p>
    <p><a href="?force=1">View on this device anyway →</a></p>
  </div>
  <style>
    @media (min-width: 721px) { #mobile-notice { display: none; } }
    @media (max-width: 720px) { .wrapped-stage { display: none; } }
  </style>
  <div class="wrapped-stage" id="stage">
    ${slides.map((html, i) => {
      const extra = html.includes('slide-finale-inner') ? ' slide-finale' : '';
      return `<section class="wrapped-slide${extra} ${i === 0 ? 'is-active' : ''}" data-index="${i}">${html}</section>`;
    }).join('')}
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
      if (new URLSearchParams(window.location.search).get('force') === '1') {
        var n = document.getElementById('mobile-notice');
        if (n) n.style.display = 'none';
        var stage = document.querySelector('.wrapped-stage');
        if (stage) stage.style.display = 'block';
      }
    })();
  </script>
</body>
</html>`;
}

interface VoterCard {
  voter_id: number;
  voter_display_name: string;
  voter_avatar_url: string;
  book_id: number | null;
  book_title: string | null;
  book_cover_url: string | null;
  isWinner: boolean;
}

function tallyBookPicks(question: BallotQuestion, answers: AnswerWithVoter[], members: BallotMember[]): {
  cards: VoterCard[];
  winnerBookIds: Set<number>;
  caption: string;
} {
  const qAnswers = answers.filter(a => a.question_id === question.id);
  const counts = new Map<number, number>();
  for (const a of qAnswers) {
    if (a.book_id !== null) counts.set(a.book_id, (counts.get(a.book_id) ?? 0) + 1);
  }
  let topCount = 0;
  for (const c of counts.values()) topCount = Math.max(topCount, c);
  const winnerBookIds = new Set<number>();
  for (const [bookId, count] of counts) if (count === topCount && topCount > 0) winnerBookIds.add(bookId);

  const byVoter = new Map<number, AnswerWithVoter>(qAnswers.map(a => [a.voter_id, a]));
  const cards: VoterCard[] = members.map(m => {
    const a = byVoter.get(m.id);
    return {
      voter_id: m.id,
      voter_display_name: m.display_name,
      voter_avatar_url: m.avatar_url,
      book_id: a?.book_id ?? null,
      book_title: a?.book_title ?? null,
      book_cover_url: a?.book_cover_url ?? null,
      isWinner: a?.book_id != null && winnerBookIds.has(a.book_id),
    };
  });

  let caption = '';
  if (winnerBookIds.size === 1) {
    const winnerId = Array.from(winnerBookIds)[0];
    const winnerTitle = qAnswers.find(a => a.book_id === winnerId)?.book_title ?? '';
    caption = topCount === members.length
      ? `— unanimous: ${winnerTitle} —`
      : `— ${winnerTitle} takes it, ${topCount} to ${members.length - topCount} —`;
  } else if (winnerBookIds.size > 1) {
    const titles = Array.from(winnerBookIds).map(id =>
      qAnswers.find(a => a.book_id === id)?.book_title ?? '').filter(Boolean);
    caption = `— a tie between ${titles.join(' and ')} —`;
  } else {
    caption = '— no votes cast —';
  }

  return { cards, winnerBookIds, caption };
}

function bookPickSlide(question: BallotQuestion, answers: AnswerWithVoter[], members: BallotMember[]): string {
  const { cards, caption } = tallyBookPicks(question, answers, members);
  return `
    <div class="slide-qmeta">Question ${question.position} of 13 · pick a book</div>
    <h2 class="slide-qtitle">${question.emoji ?? ''} ${escapeHtml(question.title)}</h2>
    <div class="slide-row">
      ${cards.map(c => `
        <div class="slide-pick ${c.isWinner ? 'is-winner' : ''}">
          <div class="av"><img src="${c.voter_avatar_url}" alt=""></div>
          <div class="name">${escapeHtml(c.voter_display_name)}</div>
          <div class="cover">${c.book_cover_url
            ? `<img src="${c.book_cover_url}" alt="${escapeHtml(c.book_title ?? '')}">`
            : escapeHtml((c.book_title ?? '').toUpperCase())}</div>
          <div class="title-cap">${escapeHtml(c.book_title ?? '—')}</div>
        </div>
      `).join('')}
    </div>
    <div class="slide-caption">${escapeHtml(caption)}</div>
  `;
}

function memberPickSlide(question: BallotQuestion, answers: AnswerWithVoter[], members: BallotMember[]): string {
  const qAnswers = answers.filter(a => a.question_id === question.id);

  const counts = new Map<number, number>();
  for (const a of qAnswers) {
    if (a.target_user_id !== null) counts.set(a.target_user_id, (counts.get(a.target_user_id) ?? 0) + 1);
  }
  let topCount = 0;
  for (const c of counts.values()) topCount = Math.max(topCount, c);
  const winnerIds = new Set<number>();
  for (const [id, count] of counts) if (count === topCount && topCount > 0) winnerIds.add(id);

  const byVoter = new Map<number, AnswerWithVoter>(qAnswers.map(a => [a.voter_id, a]));

  let caption = '';
  if (winnerIds.size === 1) {
    const winnerId = Array.from(winnerIds)[0];
    const winnerName = qAnswers.find(a => a.target_user_id === winnerId)?.target_display_name ?? '';
    caption = topCount === members.length
      ? `— unanimous: ${winnerName} —`
      : `— ${winnerName}, ${topCount} to ${members.length - topCount} —`;
  } else if (winnerIds.size > 1) {
    const names = Array.from(winnerIds).map(id =>
      qAnswers.find(a => a.target_user_id === id)?.target_display_name ?? '').filter(Boolean);
    caption = `— a tie between ${names.join(' and ')} —`;
  } else {
    caption = '— no votes cast —';
  }

  return `
    <div class="slide-qmeta">Question ${question.position} of 13 · pick a member</div>
    <h2 class="slide-qtitle">${question.emoji ?? ''} ${escapeHtml(question.title)}</h2>
    <div class="slide-row">
      ${members.map(voter => {
        const a = byVoter.get(voter.id);
        const isWinner = a?.target_user_id != null && winnerIds.has(a.target_user_id);
        return `
          <div class="slide-pick ${isWinner ? 'is-winner' : ''}">
            <div class="av"><img src="${voter.avatar_url}" alt=""></div>
            <div class="name">${escapeHtml(voter.display_name)} says</div>
            <div class="slide-pointed">
              <div class="who-av">${a?.target_avatar_url ? `<img src="${a.target_avatar_url}" alt="">` : ''}</div>
              <div class="who-name">${escapeHtml(a?.target_display_name ?? '—')}</div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
    <div class="slide-caption">${escapeHtml(caption)}</div>
  `;
}

function shortTextSlide(question: BallotQuestion, answers: AnswerWithVoter[], members: BallotMember[]): string {
  const qAnswers = answers.filter(a => a.question_id === question.id);
  const byVoter = new Map<number, string>(qAnswers.map(a => [a.voter_id, a.text_value ?? '']));
  const isWordCard = /word of the year/i.test(question.title);
  return `
    <div class="slide-qmeta">Question ${question.position} of 13 · short text</div>
    <h2 class="slide-qtitle">${question.emoji ?? ''} ${escapeHtml(question.title)}</h2>
    <div class="slide-quotes">
      ${members.map(m => {
        const text = byVoter.get(m.id) ?? '—';
        return `
          <div class="slide-quote-cell">
            <div class="who">${escapeHtml(m.display_name)}</div>
            <div class="what ${isWordCard ? 'word' : ''}">${escapeHtml(text)}</div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function leaderboardSlide(leaderboard: BookLeaderboardEntry[]): string {
  return `
    <div class="slide-qmeta">— Year in Ratings —</div>
    <h2 class="slide-qtitle">The Leaderboard</h2>
    <div class="slide-lb">
      ${leaderboard.map((entry, i) => `
        <div class="slide-lb-row ${i === 0 ? 'top' : ''}" style="opacity: ${1 - i * 0.05};">
          <div class="rank">${i + 1}</div>
          <div class="name">${escapeHtml(entry.title)}</div>
          <div class="score">${entry.avg_rating > 0 ? entry.avg_rating.toFixed(2) : '—'}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function finaleSlide(leaderboard: BookLeaderboardEntry[], members: BallotMember[]): string {
  const winner = leaderboard[0];
  if (!winner || winner.num_ratings === 0) {
    return `<div class="slide-center"><div class="big-title">No Book of the Year yet</div><div class="tag">need ratings to crown a winner</div></div>`;
  }

  const stars = (rating: number) => '★'.repeat(rating) + '☆'.repeat(5 - rating);
  const ratingByVoter = new Map<number, number>(winner.per_member.map(m => [m.user_id, m.rating]));

  return `
    <section class="slide-finale-inner">
      <div class="finale-label">— And the Cliffhanger Club Book of the Year is —</div>
      <h2 class="finale-h">Book of the Year</h2>
      <div class="finale-cover">${winner.cover_url
        ? `<img src="${winner.cover_url}" alt="${escapeHtml(winner.title)}">`
        : `<div>${escapeHtml(winner.title.toUpperCase())}<br><br>${escapeHtml(winner.author)}</div>`}</div>
      <div class="finale-title">${escapeHtml(winner.title)}</div>
      <div class="finale-author">${escapeHtml(winner.author)}${winner.year_published ? ` · ${winner.year_published}` : ''}</div>
      <div class="finale-rating">★ ${winner.avg_rating.toFixed(2)}</div>
      <div class="finale-per-member">
        ${members.map(m => {
          const r = ratingByVoter.get(m.id);
          return `
            <div class="cell">
              <div class="who">${escapeHtml(m.display_name)}</div>
              <div class="stars-sm">${r ? stars(r) : '— · —'}</div>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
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

  // Book-pick reveals
  for (const q of d.questions.filter(q => q.question_type === 'book_pick')) {
    slides.push(bookPickSlide(q, d.answers, d.members));
  }

  // Member-pick reveals
  for (const q of d.questions.filter(q => q.question_type === 'member_pick')) {
    slides.push(memberPickSlide(q, d.answers, d.members));
  }

  // Short-text quote cards
  for (const q of d.questions.filter(q => q.question_type === 'short_text')) {
    slides.push(shortTextSlide(q, d.answers, d.members));
  }

  // Finale: Book of the Year (highest average rating) — comes before the leaderboard
  // so the leaderboard plays as "and here's the full ranking" rather than the climax.
  if (d.leaderboard.length > 0 && d.leaderboard[0].num_ratings > 0) {
    slides.push(finaleSlide(d.leaderboard, d.members));
  }

  // Leaderboard (only if anyone rated anything)
  if (d.leaderboard.some(e => e.num_ratings > 0)) {
    slides.push(leaderboardSlide(d.leaderboard));
  }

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
      ${isAdmin ? '<a href="/admin/wrapped" class="nav-link">Admin</a>' : ''}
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
