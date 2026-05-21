import { User } from '../../auth';
import { BallotQuestion, BallotAnswer, EligibleBook, BallotMember, UserBookRating } from '../../db-wrapped';

interface BallotState {
  user: User;
  isAdmin: boolean;
  year: number;
  questions: BallotQuestion[];
  answers: BallotAnswer[];
  ratings: UserBookRating[];
  eligibleBooks: EligibleBook[];
  members: BallotMember[];
  totalSteps: number;
  currentStep: number;
}

export function ballotPage(state: BallotState): string {
  const {
    user, year, questions, answers, ratings,
    eligibleBooks, members, totalSteps, currentStep,
  } = state;

  const numQuestions = questions.length;
  const numBooks = eligibleBooks.length;
  const answeredByQ = new Map<number, BallotAnswer>(answers.map(a => [a.question_id, a]));
  const ratingByBook = new Map<number, number>(ratings.map(r => [r.book_id, r.rating]));

  const onQuestionScreen = currentStep <= numQuestions;
  const progressPct = Math.round((currentStep / totalSteps) * 100);

  let content: string;
  let bottomNav: string;

  if (onQuestionScreen) {
    const q = questions[currentStep - 1];
    const existing = answeredByQ.get(q.id);
    content = renderQuestion(q, existing, eligibleBooks, members, user.id);
    bottomNav = renderQuestionNav(currentStep);
  } else {
    content = renderRatings(eligibleBooks, ratingByBook);
    const allRated = numBooks > 0 && eligibleBooks.every(b => ratingByBook.has(b.id));
    bottomNav = renderRatingsNav(numQuestions, allRated);
  }

  const includeRatingsScript = !onQuestionScreen;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Wrapped Ballot - Cliffhanger Club</title>
  <link rel="icon" type="image/png" href="/images/logo.png">
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <div class="ballot-shell">
    <div class="ballot-progress"><div style="width: ${progressPct}%"></div></div>
    ${content}
    ${bottomNav}
  </div>
  ${includeRatingsScript ? ratingsScript() : ''}
</body>
</html>`;
}

function renderQuestion(
  q: BallotQuestion,
  existing: BallotAnswer | undefined,
  books: EligibleBook[],
  members: BallotMember[],
  selfId: number,
): string {
  const meta = `<div class="ballot-qmeta">Question ${q.position} of 13</div>`;
  const title = `<h1 class="ballot-qtitle">${q.emoji ?? ''} ${escapeHtml(q.title)}</h1>`;
  const hint = q.hint ? `<div class="ballot-qhint">— ${escapeHtml(q.hint)} —</div>` : '';

  let options: string;
  if (q.question_type === 'book_pick') {
    const selectedBookId = existing?.book_id ?? null;
    options = `<form method="post" action="/wrapped/ballot/answer" class="ballot-options">
      <input type="hidden" name="question_id" value="${q.id}">
      ${books.map(b => `
        <button type="submit" name="book_id" value="${b.id}" class="ballot-book-option ${selectedBookId === b.id ? 'is-selected' : ''}">
          <div class="mini-cover">${b.cover_url ? `<img src="${b.cover_url}" alt="">` : ''}</div>
          <div><div class="t">${escapeHtml(b.title)}</div><div class="a">${escapeHtml(b.author)}</div></div>
        </button>
      `).join('')}
    </form>`;
  } else if (q.question_type === 'member_pick') {
    const selectedUserId = existing?.target_user_id ?? null;
    options = `<form method="post" action="/wrapped/ballot/answer" class="ballot-options">
      <input type="hidden" name="question_id" value="${q.id}">
      ${members.filter(m => m.id !== selfId).map(m => `
        <button type="submit" name="target_user_id" value="${m.id}" class="ballot-member-option ${selectedUserId === m.id ? 'is-selected' : ''}">
          <img src="${m.avatar_url}" alt="" class="av">
          <div class="n">${escapeHtml(m.display_name)}</div>
        </button>
      `).join('')}
    </form>`;
  } else {
    const existingText = existing?.text_value ?? '';
    options = `<form method="post" action="/wrapped/ballot/answer" class="ballot-options">
      <input type="hidden" name="question_id" value="${q.id}">
      <input type="text" name="text_value" class="ballot-text" maxlength="280" placeholder="one line…" value="${escapeHtml(existingText)}" autofocus>
      <button type="submit" style="margin-top: 10px; padding: 14px; border-radius: 8px; background: var(--primary); color: #f6f5f1; border: none; font-family: Georgia, serif; font-size: 15px; font-style: italic; font-weight: 600; cursor: pointer;">Save & continue →</button>
    </form>`;
  }

  return `${meta}${title}${hint}${options}`;
}

function renderRatings(books: EligibleBook[], ratingByBook: Map<number, number>): string {
  return `
    <div class="ballot-qmeta">Final step</div>
    <h1 class="ballot-qtitle">Rate this year's reads</h1>
    <div class="ballot-qhint">— tap to rate, 1 to 5 stars · saves as you go —</div>
    ${books.map(b => {
      const r = ratingByBook.get(b.id) ?? 0;
      return `
        <div class="ballot-rating-card" data-book-id="${b.id}" data-initial-rating="${r}">
          <div class="rt">${escapeHtml(b.title)}</div>
          <div class="ra">${escapeHtml(b.author)}</div>
          <div class="ballot-stars">
            ${[1,2,3,4,5].map(n => `
              <button type="button" class="ballot-star ${n <= r ? 'on' : ''}" data-rating="${n}" aria-label="Rate ${n}">★</button>
            `).join('')}
          </div>
        </div>
      `;
    }).join('')}
  `;
}

function renderQuestionNav(currentStep: number): string {
  const backHref = currentStep > 1 ? `/wrapped/ballot?step=${currentStep - 1}` : '/';
  return `
    <div class="ballot-nav">
      <a href="${backHref}" class="btn-back">←</a>
      <a href="/wrapped/ballot?step=${currentStep + 1}" class="btn-next">Skip →</a>
    </div>
  `;
}

function renderRatingsNav(numQuestions: number, allRated: boolean): string {
  return `
    <form method="post" action="/wrapped/ballot/submit" class="ballot-nav" id="ballot-submit-form">
      <a href="/wrapped/ballot?step=${numQuestions}" class="btn-back">←</a>
      <button type="submit" class="btn-submit" id="ballot-submit-btn" ${allRated ? '' : 'disabled'}>${allRated ? 'Submit ballot ✓' : 'Rate all books to submit'}</button>
    </form>
  `;
}

function ratingsScript(): string {
  return `<script>
(function() {
  var cards = Array.prototype.slice.call(document.querySelectorAll('.ballot-rating-card'));
  var submitBtn = document.getElementById('ballot-submit-btn');
  var rated = new Set();

  cards.forEach(function(card) {
    var bookId = card.dataset.bookId;
    var initial = parseInt(card.dataset.initialRating || '0', 10);
    if (initial > 0) rated.add(bookId);

    var stars = Array.prototype.slice.call(card.querySelectorAll('.ballot-star'));
    stars.forEach(function(star) {
      star.addEventListener('click', function() {
        var rating = parseInt(star.dataset.rating, 10);
        stars.forEach(function(s) {
          var n = parseInt(s.dataset.rating, 10);
          s.classList.toggle('on', n <= rating);
        });
        rated.add(bookId);
        refreshSubmit();
        var fd = new FormData();
        fd.append('book_id', bookId);
        fd.append('rating', String(rating));
        fetch('/wrapped/ballot/rating', { method: 'POST', body: fd, credentials: 'same-origin' })
          .catch(function() { /* fire-and-forget; user can retry by tapping again */ });
      });
    });
  });

  function refreshSubmit() {
    if (!submitBtn) return;
    if (rated.size === cards.length) {
      submitBtn.removeAttribute('disabled');
      submitBtn.textContent = 'Submit ballot ✓';
    }
  }
})();
</script>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
