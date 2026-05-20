// All CSS specific to the Wrapped feature (ballot + presentation).
// Appended to the main stylesheet export.

export const wrappedStyles = `
/* ===================== Ballot (mobile) ===================== */

.ballot-shell {
  max-width: 480px;
  margin: 0 auto;
  padding: 24px 18px 96px;
  min-height: 100vh;
  box-sizing: border-box;
  font-family: Georgia, serif;
  color: var(--text);
  background: radial-gradient(ellipse at top, #f9f6ef 0%, #ebe3d2 100%);
}

.ballot-progress {
  height: 3px;
  background: rgba(91,70,54,0.15);
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: 22px;
}
.ballot-progress > div {
  background: var(--accent);
  height: 100%;
  transition: width 0.3s ease;
}

.ballot-qmeta {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.25em;
  color: var(--accent);
  font-style: italic;
}
.ballot-qtitle {
  font-size: 26px;
  margin: 8px 0 4px;
  font-weight: 400;
  font-style: italic;
  color: var(--primary);
  line-height: 1.2;
}
.ballot-qhint {
  font-size: 12px;
  color: var(--text-muted);
  font-style: italic;
  margin-bottom: 20px;
}

.ballot-options { display: flex; flex-direction: column; gap: 10px; }

.ballot-book-option,
.ballot-member-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: rgba(255,255,255,0.6);
  border-radius: 8px;
  border: 2px solid transparent;
  min-height: 56px;
  text-decoration: none;
  color: inherit;
  width: 100%;
  text-align: left;
  font-family: inherit;
  cursor: pointer;
}
.ballot-book-option.is-selected,
.ballot-member-option.is-selected {
  border-color: var(--accent);
  background: rgba(201,162,39,0.12);
}
.ballot-book-option .mini-cover {
  width: 32px; height: 48px;
  background: linear-gradient(135deg, var(--primary), var(--primary-light));
  flex-shrink: 0;
  border-radius: 2px;
  overflow: hidden;
}
.ballot-book-option .mini-cover img { width:100%; height:100%; object-fit:cover; }
.ballot-book-option .t { font-size: 14px; font-style: italic; color: var(--primary); font-weight: 600; line-height: 1.2; }
.ballot-book-option .a { font-size: 11px; color: var(--text-muted); margin-top: 2px; }

.ballot-member-option .av { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
.ballot-member-option .n { font-size: 15px; font-style: italic; color: var(--primary); font-weight: 600; }

.ballot-text {
  width: 100%;
  padding: 14px;
  background: #fff;
  border: 2px solid var(--accent);
  border-radius: 8px;
  font-family: Georgia, serif;
  font-size: 16px;
  color: var(--text);
  box-sizing: border-box;
}

.ballot-rating-card {
  background: rgba(255,255,255,0.6);
  border-radius: 10px;
  padding: 14px;
  margin-bottom: 10px;
  border-left: 3px solid var(--accent);
}
.ballot-rating-card .rt { font-size: 14px; font-style: italic; font-weight: 700; color: var(--primary); line-height: 1.2; }
.ballot-rating-card .ra { font-size: 11px; color: var(--text-muted); margin-top: 2px; margin-bottom: 10px; }
.ballot-stars { display: flex; justify-content: space-between; padding: 0 4px; }
.ballot-stars button {
  font-size: 34px;
  line-height: 1;
  color: rgba(91,70,54,0.2);
  background: none;
  border: none;
  padding: 6px;
  cursor: pointer;
  font-family: Georgia, serif;
}
.ballot-stars button.on { color: var(--accent); }

.ballot-nav {
  position: fixed;
  bottom: 0; left: 0; right: 0;
  display: flex;
  gap: 8px;
  padding: 14px 18px;
  background: rgba(246, 245, 241, 0.92);
  backdrop-filter: blur(6px);
  border-top: 1px solid var(--border);
}
.ballot-nav .btn-back,
.ballot-nav .btn-next,
.ballot-nav .btn-submit {
  flex: 1;
  padding: 14px;
  border-radius: 8px;
  text-align: center;
  font-size: 15px;
  font-style: italic;
  font-weight: 600;
  font-family: Georgia, serif;
  border: none;
  cursor: pointer;
  text-decoration: none;
  display: block;
}
.ballot-nav .btn-back {
  flex: 0 0 64px;
  background: rgba(91,70,54,0.1);
  color: var(--primary);
}
.ballot-nav .btn-next { background: var(--primary); color: #f6f5f1; }
.ballot-nav .btn-submit { background: var(--accent); color: var(--text); }
.ballot-nav button[disabled] { opacity: 0.4; cursor: not-allowed; }

.ballot-card-msg {
  padding: 32px 20px;
  text-align: center;
  background: var(--bg-card);
  border-radius: var(--radius);
  border: 1px solid var(--border);
}
.ballot-card-msg h1 { font-style: italic; color: var(--primary); }

/* ===================== Presentation (desktop) ===================== */

.wrapped-stage {
  position: fixed; inset: 0;
  background: radial-gradient(ellipse at top, #f9f6ef 0%, #ebe3d2 100%);
  color: var(--text);
  font-family: Georgia, serif;
  overflow: hidden;
  cursor: pointer;
}

.wrapped-slide {
  position: absolute; inset: 0;
  display: none;
  padding: 48px 64px;
  box-sizing: border-box;
  flex-direction: column;
}
.wrapped-slide.is-active { display: flex; }

.wrapped-slide::before {
  content: '';
  position: absolute;
  inset: 24px;
  border: 1px solid var(--accent);
  opacity: 0.5;
  pointer-events: none;
  border-radius: 6px;
}

.slide-qmeta {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.3em;
  color: var(--accent);
  font-style: italic;
}
.slide-qtitle {
  font-size: 56px;
  margin: 8px 0 32px;
  font-weight: 400;
  font-style: italic;
  color: var(--primary);
  letter-spacing: -0.01em;
}

.slide-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px;
}
.slide-pick { text-align: center; padding: 14px 6px; transition: transform 350ms; }
.slide-pick .av {
  width: 64px; height: 64px; border-radius: 50%;
  background: var(--primary);
  color: #f6f5f1;
  margin: 0 auto 14px;
  display: flex; align-items: center; justify-content: center;
  font-weight: bold; font-size: 26px; font-family: Georgia, serif;
  overflow: hidden;
}
.slide-pick .av img { width: 100%; height: 100%; object-fit: cover; }
.slide-pick .name {
  font-size: 13px; text-transform: uppercase; letter-spacing: 0.2em;
  color: var(--text-muted); margin-bottom: 14px;
}
.slide-pick .cover {
  background: linear-gradient(135deg, var(--primary), var(--primary-light));
  color: #f6f5f1;
  aspect-ratio: 2/3;
  border-radius: 3px;
  padding: 14px;
  font-size: 14px;
  font-weight: 700;
  display: flex; align-items: center; justify-content: center;
  margin: 0 auto 10px;
  max-width: 200px;
  box-shadow: 2px 2px 0 rgba(0,0,0,0.1);
  text-align: center;
  line-height: 1.25;
  overflow: hidden;
  transition: all 350ms;
}
.slide-pick .cover img { width:100%; height:100%; object-fit: cover; }
.slide-pick .title-cap {
  font-size: 14px; font-style: italic; color: var(--primary);
}

.slide-pick.is-winner .av { background: var(--accent); color: var(--text); transform: scale(1.1); }
.slide-pick.is-winner .cover {
  box-shadow: 0 0 0 2px var(--accent), 4px 6px 12px rgba(201,162,39,0.4);
  transform: translateY(-6px);
}

.slide-caption {
  margin-top: 36px;
  text-align: center;
  font-style: italic;
  color: var(--text-muted);
  font-size: 16px;
}

/* Member-pick inner card */
.slide-pointed {
  background: rgba(91,70,54,0.08);
  border-radius: 6px;
  padding: 14px 8px;
  margin-top: 6px;
}
.slide-pointed .who-av {
  width: 72px; height: 72px; border-radius: 50%;
  background: var(--primary-light);
  color: #f6f5f1;
  margin: 0 auto 6px;
  display: flex; align-items: center; justify-content: center;
  font-weight: bold; font-size: 28px;
  overflow: hidden;
}
.slide-pointed .who-av img { width:100%; height:100%; object-fit:cover; }
.slide-pointed .who-name { font-size: 14px; font-style: italic; color: var(--primary); font-weight: 600; }
.slide-pick.is-winner .slide-pointed { background: rgba(201,162,39,0.18); }
.slide-pick.is-winner .slide-pointed .who-av { background: var(--accent); color: var(--text); transform: scale(1.1); }

/* Intro / Outro */
.slide-center {
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  flex: 1;
  text-align: center;
}
.slide-center .ornament { font-size: 40px; color: var(--accent); }
.slide-center .big-title { font-size: 56px; font-style: italic; color: var(--primary); margin: 12px 0; }
.slide-center .big-year { font-size: 132px; font-weight: 700; color: var(--accent); letter-spacing: -0.04em; line-height: 1; }
.slide-center .tag { font-size: 14px; text-transform: uppercase; letter-spacing: 0.4em; color: var(--text-muted); margin-top: 18px; }

/* Stat slide */
.slide-stat .big {
  font-size: 220px; font-weight: 700; color: var(--primary);
  line-height: 1; text-align: center; letter-spacing: -0.04em; margin-top: 60px;
}
.slide-stat .stat-label { text-align: center; font-style: italic; color: var(--text-muted); font-size: 22px; margin-top: 24px; }
.slide-stat .stat-sub { text-align: center; font-size: 12px; color: var(--accent); text-transform: uppercase; letter-spacing: 0.3em; margin-top: 12px; }

/* Quote card */
.slide-quotes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-top: 24px;
}
.slide-quote-cell {
  background: rgba(255,255,255,0.5);
  border-left: 3px solid var(--accent);
  padding: 22px 24px;
}
.slide-quote-cell .who { font-size: 12px; color: var(--accent); text-transform: uppercase; letter-spacing: 0.3em; margin-bottom: 10px; }
.slide-quote-cell .what { font-size: 24px; font-style: italic; color: var(--primary); line-height: 1.4; }
.slide-quote-cell .what.word { font-size: 44px; font-weight: 700; font-style: normal; }

/* Leaderboard */
.slide-lb { display: grid; gap: 8px; margin-top: 8px; }
.slide-lb-row {
  display: grid;
  grid-template-columns: 56px 1fr auto;
  gap: 18px;
  align-items: center;
  padding: 12px 18px;
  background: rgba(255,255,255,0.4);
  border-radius: 4px;
  font-size: 18px;
}
.slide-lb-row .rank { font-style: italic; color: var(--accent); font-weight: 700; font-size: 22px; }
.slide-lb-row .name { font-style: italic; color: var(--primary); }
.slide-lb-row .score { font-weight: 700; color: var(--primary); }
.slide-lb-row.top { background: rgba(201,162,39,0.2); border-left: 4px solid var(--accent); }

/* Finale */
.wrapped-slide.slide-finale {
  background: radial-gradient(ellipse at center, var(--accent) 0%, #8a6b15 100%);
  color: #fff8e7;
}
.slide-finale::before { border-color: rgba(255,248,231,0.5); }
.slide-finale .finale-label {
  font-size: 13px; text-transform: uppercase; letter-spacing: 0.3em;
  color: rgba(255,248,231,0.8); text-align: center; margin-top: 12px;
}
.slide-finale .finale-h { font-size: 44px; margin: 10px 0 22px; font-style: italic; text-align: center; }
.slide-finale .finale-cover {
  background: linear-gradient(135deg, #2a1808, #1a0e04);
  aspect-ratio: 2/3;
  width: 220px;
  margin: 14px auto;
  display: flex; align-items: center; justify-content: center;
  padding: 18px;
  font-size: 16px;
  font-weight: 700;
  text-align: center;
  color: #fff8e7;
  box-shadow: 4px 6px 16px rgba(0,0,0,0.4);
  line-height: 1.25;
  overflow: hidden;
}
.slide-finale .finale-cover img { width:100%; height:100%; object-fit:cover; }
.slide-finale .finale-title { text-align: center; font-size: 32px; font-style: italic; margin-top: 14px; }
.slide-finale .finale-author { text-align: center; font-size: 14px; opacity: 0.9; }
.slide-finale .finale-rating { text-align: center; font-size: 56px; font-weight: 700; margin-top: 20px; letter-spacing: 0.05em; }
.slide-finale .finale-per-member {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 20px;
  max-width: 600px; margin-left: auto; margin-right: auto;
}
.slide-finale .finale-per-member .cell { text-align: center; font-size: 12px; }
.slide-finale .finale-per-member .who { opacity: 0.85; text-transform: uppercase; letter-spacing: 0.2em; }
.slide-finale .finale-per-member .stars-sm { font-size: 18px; color: #fff8e7; letter-spacing: 2px; margin-top: 4px; }

/* Mobile notice for /wrapped */
.wrapped-mobile-notice {
  padding: 32px 20px;
  text-align: center;
  font-family: Georgia, serif;
  color: var(--primary);
}

@media (max-width: 720px) {
  .wrapped-slide::before { inset: 12px; }
  .slide-qtitle { font-size: 32px; }
  .slide-stat .big { font-size: 120px; margin-top: 20px; }
  .slide-center .big-year { font-size: 88px; }
  .slide-finale .finale-per-member { grid-template-columns: repeat(2, 1fr); }
}

/* Wrapped admin */
.wrapped-admin-grid { display: grid; gap: 16px; max-width: 640px; }
.wrapped-admin-card { background: var(--bg-card); padding: 18px; border-radius: var(--radius); border: 1px solid var(--border); }
.wrapped-admin-card h3 { margin: 0 0 8px; }
.wrapped-admin-card form { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.wrapped-admin-card input[type="number"] { padding: 8px 10px; border: 1px solid var(--border); border-radius: 6px; width: 100px; font-family: inherit; }
.wrapped-admin-status { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
.wrapped-admin-status .row { display: flex; align-items: center; gap: 10px; font-size: 14px; }
.wrapped-admin-status .row img { width: 28px; height: 28px; border-radius: 50%; object-fit: cover; }
.wrapped-admin-status .row .pill { margin-left: auto; padding: 2px 10px; border-radius: 10px; font-size: 11px; }
.wrapped-admin-status .row .pill.done { background: rgba(16,185,129,0.15); color: #065f46; }
.wrapped-admin-status .row .pill.pending { background: rgba(91,70,54,0.1); color: var(--primary); }
`;
