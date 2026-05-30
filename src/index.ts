import { Hono } from 'hono';
import {
  Env,
  User,
  authMiddleware,
  requireAuth,
  requireAdmin,
  verifyUser,
  createSession,
  deleteSession,
  setSessionCookie,
  clearSessionCookie,
} from './auth';
import {
  getAllMembers,
  getBooks,
  getBookById,
  getBookOrderNumber,
  getBooksByUser,
  getUserByUsername,
  getRatingsForBook,
  setBookRating,
  clearBookRating,
  isUserInBookEra,
} from './db';
import {
  isRevealUnlocked,
  getWrappedYear, isBallotOpen,
  getBallotQuestions, getEligibleBooks, getAllBallotMembers,
  getUserBallotAnswers, getUserRatingsForYear, hasSubmitted,
  getAllSubmissionStatus, upsertBallotAnswer, setUserBookRating, recordSubmission,
  setBallotOpen, setRevealUnlocked,
  getWrappedStats, getAllAnswersForYear, getRatingsLeaderboard,
  isBallotLocked,
} from './db-wrapped';
import { loginPage } from './pages/login';
import { dashboardPage } from './pages/dashboard';
import { ballotPage } from './pages/wrapped/ballot';
import { ballotClosedPage, ballotSubmittedPage, ballotEmptyPoolPage } from './pages/wrapped/ballot-misc';
import { wrappedAdminPage } from './pages/wrapped/admin';
import { presentationPage, presentationLockedPage } from './pages/wrapped/presentation';
import { styles } from './styles';
import { getCookie } from 'hono/cookie';

type Variables = {
  user?: User;
};

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

// Serve CSS (static assets like images are served automatically from public/)
app.get('/styles.css', (c) => {
  return c.text(styles, 200, { 'Content-Type': 'text/css' });
});

// Apply auth middleware to all routes
app.use('*', authMiddleware());

// Home - dashboard or login
app.get('/', async (c) => {
  const user = c.get('user');
  if (!user) {
    return c.redirect('/login');
  }

  const isAdmin = user.username === 'mack';
  const wrappedUnlocked = await isRevealUnlocked(c.env.DB);

  return c.html(dashboardPage({ user, isAdmin, wrappedUnlocked }));
});

// Login page - shows member photos
app.get('/login', async (c) => {
  const user = c.get('user');
  if (user) {
    return c.redirect('/');
  }

  const members = await getAllMembers(c.env.DB);
  const selectedUser = c.req.query('user');
  const error = c.req.query('error');

  return c.html(loginPage(members, error || undefined, selectedUser));
});

// Handle login
app.post('/login', async (c) => {
  const body = await c.req.parseBody();
  const username = String(body.username || '').toLowerCase().trim();
  const password = String(body.password || '');

  if (!username || !password) {
    return c.redirect(`/login?user=${username}&error=Please enter your password`);
  }

  const user = await verifyUser(c.env.DB, username, password);

  if (!user) {
    return c.redirect(`/login?user=${username}&error=Incorrect password`);
  }

  const sessionId = await createSession(c.env.DB, user.id);
  setSessionCookie(c, sessionId);

  return c.redirect('/');
});

// Logout
app.get('/logout', async (c) => {
  const sessionId = getCookie(c, 'session');
  if (sessionId) {
    await deleteSession(c.env.DB, sessionId);
  }
  clearSessionCookie(c);
  return c.redirect('/login');
});

// Books page
app.get('/books', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const isAdmin = user.username === 'mack';
  const books = await getBooks(c.env.DB);

  const completedCount = books.filter(b => b.status === 'completed').length;
  // Number completed books oldest→newest (No 01 = oldest). getBooks is ordered
  // era.ordinal DESC, id DESC, so iterating in reverse gives ascending chrono.
  const orderByBookId = new Map<number, number>();
  let n = 0;
  for (let i = books.length - 1; i >= 0; i--) {
    if (books[i].status === 'completed') { n += 1; orderByBookId.set(books[i].id, n); }
  }

  return c.html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Books - Cliffhanger Club</title>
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
      <a href="/books" class="nav-link active">Books</a>
      <a href="/wrapped" class="nav-link">Wrapped</a>
      ${isAdmin ? '<a href="/admin/wrapped" class="nav-link">Admin</a>' : ''}
      <div class="nav-user">
        <img src="${user.avatar_url}" alt="${user.display_name}" class="nav-avatar">
        <a href="/logout" class="nav-link">Logout</a>
      </div>
    </div>
  </nav>

  <div class="container">
    <div class="page-header">
      <h1>Our Books</h1>
      <p>${completedCount} books read together</p>
    </div>

    <div class="books-list">
      ${books.map((book, i) => {
        const prev = books[i - 1];
        const showDivider = i === 0 || (prev && prev.era_ordinal !== book.era_ordinal);
        const divider = showDivider && book.era_name
          ? `<div class="books-era-divider"><span>${book.era_name}</span></div>`
          : '';
        const orderNum = orderByBookId.get(book.id);
        const isNext = book.status !== 'completed';
        return `
        ${divider}
        <article class="book-row${isNext ? ' book-row--next' : ''}">
          <div class="book-row-stamp" aria-hidden="true">
            ${isNext
              ? `<span class="book-row-stamp-next">Next</span>`
              : `<span class="book-row-stamp-no">N<sup>o</sup></span>
                 <span class="book-row-stamp-num">${String(orderNum ?? 0).padStart(2, '0')}</span>`}
          </div>
          <a href="/books/${book.id}" class="book-row-main" aria-label="${book.title} by ${book.author}">
            <div class="book-row-cover">
              ${book.cover_url
                ? `<img src="${book.cover_url}" alt="" class="book-row-cover-img" loading="lazy">`
                : `<div class="book-row-cover-placeholder">${book.title.charAt(0)}</div>`}
            </div>
            <div class="book-row-info">
              <div class="book-title">${book.title}</div>
              <div class="book-author">${book.author}</div>
            </div>
          </a>
          <a href="/profile/${book.added_by_name.toLowerCase()}" class="book-row-picker">
            <img src="${book.added_by_avatar}" alt="${book.added_by_name}" class="book-row-picker-avatar">
            <div class="book-row-picker-meta">
              <span class="book-row-picker-label">picked by</span>
              <span class="book-row-picker-name">${book.added_by_name}</span>
            </div>
          </a>
        </article>
      `;
      }).join('')}
    </div>
  </div>
</body>
</html>`);
});

// Book detail page
app.get('/books/:id', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const isAdmin = user.username === 'mack';
  const bookId = parseInt(c.req.param('id'));
  const book = await getBookById(c.env.DB, bookId);

  if (!book) {
    return c.redirect('/books');
  }

  const orderNumber = await getBookOrderNumber(c.env.DB, bookId);
  const ratings = await getRatingsForBook(c.env.DB, bookId);
  const myRating = ratings.find(r => r.user_id === user.id)?.rating ?? 0;
  const hasRated = myRating > 0;
  const rated = ratings.filter(r => r.rating !== null);
  const avg = hasRated && rated.length
    ? (rated.reduce((s, r) => s + (r.rating as number), 0) / rated.length)
    : null;

  const stars = (filled: number) =>
    [1, 2, 3, 4, 5].map(n => `<span class="star ${n <= filled ? 'on' : 'off'}">★</span>`).join('');

  const orderLabel = orderNumber > 0 ? `No ${String(orderNumber).padStart(2, '0')}` : 'Next read';
  const others = ratings.filter(r => r.user_id !== user.id);

  return c.html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${book.title} - Cliffhanger Club</title>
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
      <a href="/books" class="nav-link active">Books</a>
      <a href="/wrapped" class="nav-link">Wrapped</a>
      ${isAdmin ? '<a href="/admin/wrapped" class="nav-link">Admin</a>' : ''}
      <div class="nav-user">
        <img src="${user.avatar_url}" alt="${user.display_name}" class="nav-avatar">
        <a href="/logout" class="nav-link">Logout</a>
      </div>
    </div>
  </nav>

  <div class="container">
    <a href="/books" class="back-link">← Back to Books</a>

    <section class="book-paper">
      <div class="book-hero">
        <div class="book-hero-cover">
          ${book.cover_url
            ? `<img src="${book.cover_url}" alt="Cover of ${book.title}" class="book-hero-cover-img" loading="lazy">`
            : `<div class="book-hero-cover-placeholder" aria-hidden="true">${book.title.charAt(0)}</div>`}
        </div>
        <div class="book-hero-meta">
          <div class="book-eyebrow book-hero-eyebrow">Cliffhanger Club · ${orderLabel}</div>
          <h1 class="book-hero-title">${book.title}</h1>
          <p class="book-hero-author">by ${book.author}</p>

          <a href="/profile/${book.added_by_name.toLowerCase()}" class="book-picker">
            <img src="${book.added_by_avatar}" alt="${book.added_by_name}" class="book-picker-avatar">
            <span class="book-picker-text">
              <span class="book-eyebrow">Picked by</span>
              <span class="book-picker-name">${book.added_by_name}</span>
            </span>
          </a>
        </div>
      </div>
    </section>

    <section class="book-paper">
      <div class="verdicts-header">
        <div class="book-eyebrow">— Verdicts —</div>
        ${hasRated && avg !== null
          ? `<div class="verdicts-avg"><b>${avg.toFixed(1)}</b> avg · ${rated.length} of ${ratings.length}</div>`
          : `<div class="verdicts-avg-empty">Rate to see others</div>`}
      </div>

      <form action="/books/${book.id}/rating" method="post" class="your-verdict">
        <div class="your-verdict-label">Your<br>verdict</div>
        <div class="your-verdict-stars">
          ${[1, 2, 3, 4, 5].map(n => `
            <button type="submit" name="rating" value="${n}" class="your-verdict-star ${n <= myRating ? 'on' : 'off'}" aria-label="Rate ${n} star${n === 1 ? '' : 's'}">★</button>
          `).join('')}
        </div>
        <div class="your-verdict-hint">
          ${hasRated
            ? `tap a star to change · <button type="submit" name="rating" value="0" class="your-verdict-clear" aria-label="Clear rating">clear</button>`
            : `tap a star to rate`}
        </div>
      </form>

      ${hasRated ? `
        <div class="verdict-stamps">
          ${others.map(r => r.rating !== null ? `
            <div class="verdict-stamp">
              <img src="${r.avatar_url}" alt="${r.display_name}" class="verdict-stamp-avatar">
              <div>
                <div class="verdict-stamp-name">${r.display_name}</div>
                <div class="verdict-stamp-stars">${stars(r.rating)}</div>
              </div>
            </div>
          ` : `
            <div class="verdict-stamp pending">
              <img src="${r.avatar_url}" alt="${r.display_name}" class="verdict-stamp-avatar">
              <div>
                <div class="verdict-stamp-name">${r.display_name}</div>
                <div class="verdict-stamp-pending-label">— awaiting —</div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `<p class="verdicts-locked">Pick your rating to reveal what everyone else thought.</p>`}
    </section>
  </div>
</body>
</html>`);
});

// Set or clear current user's rating for a book
app.post('/books/:id/rating', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const bookId = parseInt(c.req.param('id'));
  const body = await c.req.parseBody();
  const rating = parseInt(String(body.rating ?? ''));

  // Only members who read the book (its era) may rate it.
  if (!(await isUserInBookEra(c.env.DB, bookId, user.id))) {
    return c.redirect(`/books/${bookId}`);
  }

  if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
    await setBookRating(c.env.DB, bookId, user.id, rating);
  } else if (rating === 0) {
    await clearBookRating(c.env.DB, bookId, user.id);
  }

  return c.redirect(`/books/${bookId}`);
});

// Profile page
app.get('/profile/:username', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const isAdmin = user.username === 'mack';
  const username = c.req.param('username').toLowerCase();
  const profile = await getUserByUsername(c.env.DB, username);

  if (!profile) {
    return c.redirect('/');
  }

  const picks = await getBooksByUser(c.env.DB, username);

  return c.html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${profile.display_name} - Cliffhanger Club</title>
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
      ${isAdmin ? '<a href="/admin/wrapped" class="nav-link">Admin</a>' : ''}
      <div class="nav-user">
        <img src="${user.avatar_url}" alt="${user.display_name}" class="nav-avatar">
        <a href="/logout" class="nav-link">Logout</a>
      </div>
    </div>
  </nav>

  <div class="container">
    <div class="profile-header">
      <img src="${profile.avatar_url}" alt="${profile.display_name}" class="profile-avatar">
      <h1 class="profile-name">${profile.display_name}</h1>
      <p class="profile-stats">${picks.length} book${picks.length !== 1 ? 's' : ''} picked</p>
    </div>

    ${picks.length > 0 ? `
    <div class="profile-section">
      <h2>Picks</h2>
      <div class="books-list">
        ${picks.map(book => `
          <a href="/books/${book.id}" class="book-card">
            <div class="book-info">
              <div class="book-title">${book.title}</div>
              <div class="book-author">${book.author}</div>
            </div>
          </a>
        `).join('')}
      </div>
    </div>
    ` : `
    <p class="profile-empty">No picks yet</p>
    `}
  </div>
</body>
</html>`);
});

// Admin redirects to the single admin surface
app.get('/admin', requireAuth(), requireAdmin(), (c) => c.redirect('/admin/wrapped'));

// ----- Wrapped (placeholder; filled in by later tasks) -----

app.get('/wrapped', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const isAdmin = user.username === 'mack';
  const unlocked = await isRevealUnlocked(c.env.DB);
  if (!unlocked) return c.html(presentationLockedPage(user, isAdmin));

  const year = await getWrappedYear(c.env.DB);
  const [stats, questions, answers, members, leaderboard] = await Promise.all([
    getWrappedStats(c.env.DB, year),
    getBallotQuestions(c.env.DB, year),
    getAllAnswersForYear(c.env.DB, year),
    getAllBallotMembers(c.env.DB, year),
    getRatingsLeaderboard(c.env.DB, year),
  ]);

  return c.html(presentationPage({
    user, isAdmin, year, stats, questions, answers, members, leaderboard,
  }));
});
app.get('/wrapped/ballot', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const isAdmin = user.username === 'mack';
  const year = await getWrappedYear(c.env.DB);
  const open = await isBallotOpen(c.env.DB);

  if (!open) return c.html(ballotClosedPage(user, isAdmin));

  const submitted = await hasSubmitted(c.env.DB, year, user.id);
  if (submitted) {
    const status = await getAllSubmissionStatus(c.env.DB, year);
    const allSubmitted = status.every(s => s.submitted);
    return c.html(ballotSubmittedPage(user, isAdmin, allSubmitted));
  }

  const [questions, eligibleBooks, members, answers, ratings] = await Promise.all([
    getBallotQuestions(c.env.DB, year),
    getEligibleBooks(c.env.DB, year),
    getAllBallotMembers(c.env.DB, year),
    getUserBallotAnswers(c.env.DB, year, user.id),
    getUserRatingsForYear(c.env.DB, year, user.id),
  ]);

  if (eligibleBooks.length === 0) return c.html(ballotEmptyPoolPage(user, isAdmin, year));

  const totalSteps = questions.length + eligibleBooks.length;

  // Resume at first unanswered question; if all answered, the ratings screen.
  let resumeStep = questions.length + 1;
  for (let i = 0; i < questions.length; i++) {
    if (!answers.find(a => a.question_id === questions[i].id)) {
      resumeStep = i + 1;
      break;
    }
  }

  const requestedStep = parseInt(c.req.query('step') ?? '', 10);
  const stepFromQuery = Number.isFinite(requestedStep) && requestedStep >= 1 && requestedStep <= questions.length + 1
    ? requestedStep
    : null;

  const currentStep = stepFromQuery ?? resumeStep;

  return c.html(ballotPage({
    user, isAdmin, year, questions, answers, ratings, eligibleBooks, members,
    totalSteps, currentStep,
  }));
});
app.post('/wrapped/ballot/answer', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const year = await getWrappedYear(c.env.DB);
  const open = await isBallotOpen(c.env.DB);
  if (!open) return c.redirect('/wrapped/ballot');

  if (await hasSubmitted(c.env.DB, year, user.id)) {
    return c.redirect('/wrapped/ballot');
  }

  const body = await c.req.parseBody();
  const questionId = parseInt(String(body.question_id ?? ''), 10);
  if (!Number.isFinite(questionId)) return c.text('Bad request', 400);

  const questions = await getBallotQuestions(c.env.DB, year);
  const q = questions.find(q => q.id === questionId);
  if (!q) return c.text('Unknown question', 400);

  const eligibleBooks = await getEligibleBooks(c.env.DB, year);
  const eligibleIds = new Set(eligibleBooks.map(b => b.id));

  if (q.question_type === 'book_pick') {
    const bookId = parseInt(String(body.book_id ?? ''), 10);
    if (!Number.isFinite(bookId) || !eligibleIds.has(bookId)) return c.text('Invalid book', 400);
    await upsertBallotAnswer(c.env.DB, q.id, user.id, { book_id: bookId });
  } else if (q.question_type === 'member_pick') {
    const targetUserId = parseInt(String(body.target_user_id ?? ''), 10);
    if (!Number.isFinite(targetUserId)) return c.text('Invalid member', 400);
    if (targetUserId === user.id) return c.text('Cannot pick yourself', 400);
    await upsertBallotAnswer(c.env.DB, q.id, user.id, { target_user_id: targetUserId });
  } else {
    const text = String(body.text_value ?? '').trim().slice(0, 280);
    if (!text) return c.text('Text required', 400);
    await upsertBallotAnswer(c.env.DB, q.id, user.id, { text_value: text });
  }

  const nextStep = q.position + 1;
  return c.redirect(`/wrapped/ballot?step=${nextStep}`);
});
// Save a single rating from the ballot's JS-driven ratings screen.
// Fire-and-forget: returns 204 instead of redirecting so the page doesn't reload.
app.post('/wrapped/ballot/rating', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const year = await getWrappedYear(c.env.DB);
  const open = await isBallotOpen(c.env.DB);
  if (!open) return c.body(null, 409);

  if (await hasSubmitted(c.env.DB, year, user.id)) {
    return c.body(null, 409);
  }

  const body = await c.req.parseBody();
  const bookId = parseInt(String(body.book_id ?? ''), 10);
  const rating = parseInt(String(body.rating ?? ''), 10);
  if (!Number.isFinite(bookId) || !Number.isFinite(rating) || rating < 1 || rating > 5) {
    return c.text('Bad request', 400);
  }

  const eligibleBooks = await getEligibleBooks(c.env.DB, year);
  if (!eligibleBooks.some(b => b.id === bookId)) return c.text('Invalid book', 400);

  await setUserBookRating(c.env.DB, bookId, user.id, rating);
  return c.body(null, 204);
});
app.post('/wrapped/ballot/submit', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const year = await getWrappedYear(c.env.DB);
  const open = await isBallotOpen(c.env.DB);
  if (!open) return c.redirect('/wrapped/ballot');

  if (await hasSubmitted(c.env.DB, year, user.id)) {
    return c.redirect('/wrapped/ballot');
  }

  const [questions, eligibleBooks, answers, ratings] = await Promise.all([
    getBallotQuestions(c.env.DB, year),
    getEligibleBooks(c.env.DB, year),
    getUserBallotAnswers(c.env.DB, year, user.id),
    getUserRatingsForYear(c.env.DB, year, user.id),
  ]);

  const answeredIds = new Set(answers.map(a => a.question_id));
  const missingQuestion = questions.find(q => !answeredIds.has(q.id));
  if (missingQuestion) {
    return c.redirect(`/wrapped/ballot?step=${missingQuestion.position}`);
  }

  const ratedIds = new Set(ratings.map(r => r.book_id));
  const missingRating = eligibleBooks.find(b => !ratedIds.has(b.id));
  if (missingRating) {
    return c.redirect(`/wrapped/ballot?step=${questions.length + 1}`);
  }

  await recordSubmission(c.env.DB, year, user.id);
  return c.redirect('/wrapped/ballot');
});
app.get('/admin/wrapped', requireAuth(), requireAdmin(), async (c) => {
  const user = c.get('user')!;
  const [year, ballotOpen, revealUnlocked, ballotLocked] = await Promise.all([
    getWrappedYear(c.env.DB),
    isBallotOpen(c.env.DB),
    isRevealUnlocked(c.env.DB),
    isBallotLocked(c.env.DB),
  ]);
  const status = await getAllSubmissionStatus(c.env.DB, year);
  return c.html(wrappedAdminPage(user, year, ballotOpen, revealUnlocked, status, ballotLocked));
});

app.post('/admin/wrapped/ballot-open', requireAuth(), requireAdmin(), async (c) => {
  if (await isBallotLocked(c.env.DB)) {
    return c.redirect('/admin/wrapped');
  }
  const body = await c.req.parseBody();
  await setBallotOpen(c.env.DB, String(body.open ?? '') === 'true');
  return c.redirect('/admin/wrapped');
});

app.post('/admin/wrapped/reveal', requireAuth(), requireAdmin(), async (c) => {
  const body = await c.req.parseBody();
  await setRevealUnlocked(c.env.DB, String(body.unlocked ?? '') === 'true');
  return c.redirect('/admin/wrapped');
});

export default app;
