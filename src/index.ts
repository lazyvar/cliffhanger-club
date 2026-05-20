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
  getQuestions,
  getUserAnswers,
  saveAnswer,
  getAllAnswers,
  isWrappedVisible,
  toggleWrappedVisibility,
  getCompletionStatus,
  getBooks,
  getBookById,
  getBookOrderNumber,
  getBooksByUser,
  getUserByUsername,
  getRatingsForBook,
  setBookRating,
  clearBookRating,
} from './db';
import { loginPage } from './pages/login';
import { dashboardPage } from './pages/dashboard';
import { questionsPage } from './pages/questions';
import { wrappedPage, wrappedLockedPage } from './pages/wrapped';
import { adminPage } from './pages/admin';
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
  const wrappedVisible = await isWrappedVisible(c.env.DB);

  return c.html(dashboardPage({ user, isAdmin, wrappedVisible }));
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
      ${isAdmin ? '<a href="/admin" class="nav-link">Admin</a>' : ''}
      <div class="nav-user">
        <img src="${user.avatar_url}" alt="${user.display_name}" class="nav-avatar">
        <a href="/logout" class="nav-link">Logout</a>
      </div>
    </div>
  </nav>

  <div class="container">
    <div class="page-header">
      <h1>Our Books</h1>
      <p>${books.length} books read together</p>
    </div>

    <div class="books-list">
      ${books.map((book, i) => {
        const orderNum = books.length - i;
        return `
        <article class="book-row">
          <div class="book-row-stamp" aria-hidden="true">
            <span class="book-row-stamp-no">N<sup>o</sup></span>
            <span class="book-row-stamp-num">${String(orderNum).padStart(2, '0')}</span>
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

  const orderLabel = `No ${String(orderNumber).padStart(2, '0')}`;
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
      ${isAdmin ? '<a href="/admin" class="nav-link">Admin</a>' : ''}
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
      ${isAdmin ? '<a href="/admin" class="nav-link">Admin</a>' : ''}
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

// Wrapped questions page (requires auth)
app.get('/wrapped/questions', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const questions = await getQuestions(c.env.DB);
  const answers = await getUserAnswers(c.env.DB, user.id);
  const wrappedVisible = await isWrappedVisible(c.env.DB);
  const isAdmin = user.username === 'mack';

  return c.html(questionsPage(user, questions, answers, isAdmin, wrappedVisible));
});

// Save answers
app.post('/wrapped/questions', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const body = await c.req.parseBody();
  const questions = await getQuestions(c.env.DB);

  for (const question of questions) {
    const answer = body[`q_${question.id}`];
    if (answer && typeof answer === 'string' && answer.trim()) {
      await saveAnswer(c.env.DB, user.id, question.id, answer.trim());
    }
  }

  const answers = await getUserAnswers(c.env.DB, user.id);
  const wrappedVisible = await isWrappedVisible(c.env.DB);
  const isAdmin = user.username === 'mack';

  return c.html(questionsPage(user, questions, answers, isAdmin, wrappedVisible, true));
});

// Wrapped page (requires auth)
app.get('/wrapped', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const isAdmin = user.username === 'mack';
  const wrappedVisible = await isWrappedVisible(c.env.DB);

  if (!wrappedVisible) {
    return c.html(wrappedLockedPage(user, isAdmin));
  }

  const questions = await getQuestions(c.env.DB);
  const answers = await getAllAnswers(c.env.DB);

  return c.html(wrappedPage(user, questions, answers, isAdmin));
});

// Admin page (requires admin)
app.get('/admin', requireAuth(), requireAdmin(), async (c) => {
  const user = c.get('user')!;
  const wrappedVisible = await isWrappedVisible(c.env.DB);
  const completionStatus = await getCompletionStatus(c.env.DB);

  return c.html(adminPage(user, wrappedVisible, completionStatus));
});

// Toggle wrapped visibility
app.post('/admin/toggle-wrapped', requireAuth(), requireAdmin(), async (c) => {
  await toggleWrappedVisibility(c.env.DB);
  return c.redirect('/admin');
});

export default app;
