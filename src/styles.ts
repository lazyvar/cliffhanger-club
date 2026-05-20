export const styles = `/* CSS Variables */
:root {
  --bg-dark: #F6F5F1;
  --bg-card: #ffffff;
  --bg-card-hover: #f5f1eb;
  --primary: #5b4636;
  --primary-light: #7a6350;
  --accent: #c9a227;
  --success: #10b981;
  --danger: #ef4444;
  --text: #2c2416;
  --text-muted: #6b5d4d;
  --border: #e0d6c8;
  --shadow: 0 4px 6px -1px rgb(0 0 0 / 0.3), 0 2px 4px -2px rgb(0 0 0 / 0.2);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.3), 0 4px 6px -4px rgb(0 0 0 / 0.2);
  --radius: 16px;
  --radius-sm: 8px;
}

/* Reset */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

/* Prevent iOS zoom on input focus */
@media (max-width: 768px) {
  input, textarea, select {
    font-size: 16px !important;
  }
}

/* Smooth scrolling */
html {
  scroll-behavior: smooth;
  -webkit-tap-highlight-color: transparent;
}

/* Base */
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
  background: var(--bg-dark);
  color: var(--text);
  line-height: 1.6;
  min-height: 100vh;
}

/* Container */
.container {
  max-width: 900px;
  margin: 0 auto;
  padding: 2rem 1rem;
}

/* Navbar */
.navbar {
  background: var(--bg-card);
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--border);
}

.nav-brand {
  display: flex;
  align-items: center;
  text-decoration: none;
}

.nav-logo {
  height: 40px;
  width: 40px;
  border-radius: 50%;
  object-fit: cover;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.nav-user {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.nav-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--primary);
}

.nav-link {
  color: var(--text-muted);
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s;
  padding: 0.5rem 1rem;
  border-radius: var(--radius-sm);
}

.nav-link:hover {
  color: var(--text);
  background: var(--bg-card-hover);
}

.nav-link.active {
  color: var(--primary-light);
  background: rgba(99, 102, 241, 0.1);
}

/* Login Page */
.login-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding: 3rem 1.5rem 1.5rem;
}

.login-header {
  text-align: center;
  margin-bottom: 2rem;
}

.login-logo {
  width: 180px;
  height: 180px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 1rem;
}

.login-title {
  font-family: 'Georgia', 'Times New Roman', serif;
  font-size: 1.75rem;
  font-weight: 400;
  letter-spacing: 0.02em;
  color: var(--text);
}

.login-header p {
  color: var(--text-muted);
  font-size: 1.1rem;
}

.member-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
  width: 90vw;
  max-width: 500px;
}

.member-grid .member-avatar {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  object-fit: cover;
  cursor: pointer;
  transition: transform 0.15s ease;
}

.member-grid .member-avatar:hover {
  transform: scale(1.05);
}

.member-grid .member-avatar:active {
  transform: scale(0.98);
}

/* Password Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.modal {
  background: var(--bg-card);
  border-radius: var(--radius);
  padding: 2rem;
  max-width: 400px;
  width: 90%;
  box-shadow: var(--shadow-lg);
}

.modal-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.modal-avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--primary);
}

.modal-title {
  font-size: 1.25rem;
  font-weight: 600;
}

.modal-subtitle {
  color: var(--text-muted);
  font-size: 0.875rem;
}

/* Forms */
.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  font-weight: 500;
  margin-bottom: 0.5rem;
  color: var(--text-muted);
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 0.875rem 1rem;
  background: #ffffff;
  border: 2px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 1rem;
  color: var(--text);
  transition: border-color 0.2s, box-shadow 0.2s;
}

.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.2);
}

.form-group input::placeholder,
.form-group textarea::placeholder {
  color: var(--text-muted);
}

textarea {
  resize: vertical;
  min-height: 100px;
  font-family: inherit;
}

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.875rem 1.5rem;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
  transition: all 0.2s;
  min-height: 44px; /* Touch-friendly minimum */
}

.btn-primary {
  background: var(--primary);
  color: white;
}

.btn-primary:hover {
  background: var(--primary-light);
  transform: translateY(-1px);
}

.btn-primary:active {
  transform: translateY(0);
}

.btn-secondary {
  background: var(--bg-card-hover);
  color: var(--text);
}

.btn-secondary:hover {
  background: var(--border);
}

.btn-success {
  background: var(--success);
  color: white;
}

.btn-danger {
  background: var(--danger);
  color: white;
}

.btn-block {
  width: 100%;
}

.btn-group {
  display: flex;
  gap: 0.75rem;
}

/* Alerts */
.error {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #fca5a5;
  padding: 0.875rem 1rem;
  border-radius: var(--radius-sm);
  margin-bottom: 1rem;
  font-size: 0.875rem;
}

.success {
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.3);
  color: #6ee7b7;
  padding: 0.875rem 1rem;
  border-radius: var(--radius-sm);
  margin-bottom: 1rem;
  font-size: 0.875rem;
}

/* Page Header */
.page-header {
  margin-bottom: 2rem;
}

.page-header h1 {
  font-size: 2rem;
  margin-bottom: 0.5rem;
}

.page-header p {
  color: var(--text-muted);
}

/* Cards */
.card {
  background: var(--bg-card);
  border-radius: var(--radius);
  padding: 1.5rem;
  box-shadow: var(--shadow);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.card-title {
  font-size: 1.1rem;
  font-weight: 600;
}

/* Dashboard Grid */
.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem;
}

.feature-card {
  background: var(--bg-card);
  border-radius: var(--radius);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  transition: all 0.2s;
  text-decoration: none;
  color: var(--text);
  border: 1px solid var(--border);
}

.feature-card:hover {
  background: var(--bg-card-hover);
  border-color: var(--primary);
  transform: translateY(-2px);
}

.feature-card:active {
  transform: translateY(0);
}

.feature-icon {
  font-size: 2.5rem;
  margin-bottom: 1rem;
}

.feature-title {
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.feature-desc {
  color: var(--text-muted);
  font-size: 0.9rem;
  flex-grow: 1;
}

.feature-badge {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  background: rgba(99, 102, 241, 0.2);
  color: var(--primary-light);
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  margin-top: 1rem;
  align-self: flex-start;
}

.feature-badge.locked {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
}

/* Question Cards */
.questions-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.question-card {
  background: var(--bg-card);
  padding: 1.5rem;
  border-radius: var(--radius);
  border: 1px solid var(--border);
}

.question-text {
  display: block;
  font-weight: 600;
  margin-bottom: 1rem;
  font-size: 1.1rem;
}

.question-card textarea {
  background: #ffffff;
  border: 2px solid var(--border);
  color: var(--text);
}

/* Rating Group */
.rating-group {
  display: flex;
  gap: 0.75rem;
}

.rating-option {
  cursor: pointer;
}

.rating-option input {
  display: none;
}

.rating-value {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background: #ffffff;
  border: 2px solid var(--border);
  border-radius: var(--radius-sm);
  font-weight: 600;
  font-size: 1.25rem;
  color: var(--text);
  transition: all 0.2s;
}

.rating-option input:checked + .rating-value {
  background: var(--primary);
  border-color: var(--primary);
  color: white;
}

.rating-option:hover .rating-value {
  border-color: var(--primary);
}

/* Form Actions */
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 1rem;
}

/* Locked Card */
.locked-card {
  max-width: 500px;
  margin: 4rem auto;
  background: var(--bg-card);
  padding: 3rem;
  border-radius: var(--radius);
  text-align: center;
  border: 1px solid var(--border);
}

.locked-icon {
  font-size: 4rem;
  margin-bottom: 1.5rem;
}

.locked-card h1 {
  margin-bottom: 1rem;
}

.locked-card p {
  color: var(--text-muted);
  margin-bottom: 2rem;
}

/* Wrapped Styles */
.wrapped-hero {
  text-align: center;
  padding: 3rem 1rem;
}

.wrapped-title {
  font-size: 3rem;
  font-weight: 800;
  margin-bottom: 0.5rem;
  color: var(--primary);
}

.wrapped-subtitle {
  font-size: 1.25rem;
  color: var(--text-muted);
}

.wrapped-grid {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.wrapped-card {
  background: var(--bg-card);
  padding: 2rem;
  border-radius: var(--radius);
  border: 1px solid var(--border);
}

.wrapped-question {
  font-size: 1.25rem;
  margin-bottom: 1.5rem;
}

.wrapped-stat {
  text-align: center;
  padding: 1.5rem;
  background: linear-gradient(135deg, var(--primary) 0%, #8b5cf6 100%);
  border-radius: var(--radius-sm);
  color: white;
  margin-bottom: 1.5rem;
}

.stat-value {
  display: block;
  font-size: 3rem;
  font-weight: 800;
}

.stat-label {
  font-size: 0.875rem;
  opacity: 0.9;
}

.wrapped-responses {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.response {
  padding: 1rem;
  background: var(--bg-card-hover);
  border-radius: var(--radius-sm);
}

.response-author {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
  color: var(--primary-light);
  margin-bottom: 0.5rem;
}

.response-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  object-fit: cover;
}

.response-text {
  color: var(--text);
  line-height: 1.6;
}

.response-value {
  font-size: 1.25rem;
}

.wrapped-footer {
  text-align: center;
  padding: 3rem 1rem;
}

.wrapped-footer p {
  margin-bottom: 0.5rem;
  color: var(--text-muted);
}

.wrapped-signature {
  font-style: italic;
  color: var(--primary-light);
}

/* Admin Styles */
.admin-section {
  margin-bottom: 2rem;
}

.admin-section h2 {
  font-size: 1.25rem;
  margin-bottom: 1rem;
}

.admin-card {
  background: var(--bg-card);
  padding: 1.5rem;
  border-radius: var(--radius);
  border: 1px solid var(--border);
}

.status-indicator {
  display: inline-block;
  padding: 0.5rem 1rem;
  border-radius: 9999px;
  font-weight: 600;
  font-size: 0.875rem;
  margin-bottom: 1rem;
}

.status-visible {
  background: rgba(16, 185, 129, 0.2);
  color: #6ee7b7;
}

.status-hidden {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
}

.admin-card > p {
  color: var(--text-muted);
  margin-bottom: 1rem;
}

/* Completion Table */
.completion-table {
  width: 100%;
  border-collapse: collapse;
}

.completion-table th,
.completion-table td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--border);
}

.completion-table th {
  font-weight: 600;
  color: var(--text-muted);
  font-size: 0.875rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.completion-table td {
  color: var(--text);
}

.progress-bar {
  width: 100px;
  height: 8px;
  background: var(--border);
  border-radius: 9999px;
  overflow: hidden;
  display: inline-block;
  vertical-align: middle;
  margin-right: 0.5rem;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--primary) 0%, #8b5cf6 100%);
  border-radius: 9999px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 0.875rem;
  color: var(--text-muted);
}

/* Badges */
.badge {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
}

.badge-complete {
  background: rgba(16, 185, 129, 0.2);
  color: #6ee7b7;
}

.badge-pending {
  background: rgba(245, 158, 11, 0.2);
  color: #fcd34d;
}

/* Books List */
.books-list {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

/* --- Books list: library checkout card --- */
.book-row {
  display: flex;
  align-items: stretch;
  background: #fefcf6;
  border-radius: 6px;
  border: 1px solid var(--border);
  position: relative;
  overflow: hidden;
  transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
  box-shadow: 0 1px 0 rgba(91, 70, 54, 0.04), 0 2px 6px -2px rgba(91, 70, 54, 0.08);
}

/* Hole-punch decoration on the left edge — like a real library card */
.book-row::before {
  content: '';
  position: absolute;
  left: 14px;
  top: 0;
  bottom: 0;
  width: 1px;
  background:
    repeating-linear-gradient(
      180deg,
      var(--border) 0,
      var(--border) 6px,
      transparent 6px,
      transparent 12px
    );
  opacity: 0.7;
}

.book-row:hover {
  border-color: var(--primary);
  transform: translateY(-3px);
  box-shadow: 0 1px 0 rgba(91, 70, 54, 0.06), 0 12px 28px -10px rgba(91, 70, 54, 0.28);
}

/* Stamped serial number — like an ink rubber stamp on the card */
.book-row-stamp {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 0.6rem 0 1.6rem;
  font-family: Georgia, 'Times New Roman', serif;
  color: var(--primary);
  line-height: 1;
  letter-spacing: -0.01em;
  transform: rotate(-3deg);
  transform-origin: center;
}

.book-row-stamp-no {
  font-size: 0.72rem;
  font-style: italic;
  letter-spacing: 0.04em;
  color: var(--accent);
  margin-bottom: 0.1rem;
}

.book-row-stamp-no sup {
  font-size: 0.65em;
  vertical-align: super;
  margin-left: -1px;
}

.book-row-stamp-num {
  font-size: 2.4rem;
  font-weight: 700;
  font-style: italic;
  font-variant-numeric: lining-nums;
  letter-spacing: -0.04em;
}

.book-row-main {
  display: flex;
  align-items: center;
  gap: 1.1rem;
  padding: 1rem 1.1rem 1rem 0.6rem;
  text-decoration: none;
  color: inherit;
  flex-grow: 1;
  min-width: 0;
}

.book-row-cover {
  flex-shrink: 0;
  width: 56px;
  height: 84px;
  border-radius: 2px;
  overflow: hidden;
  background: var(--bg-card-hover);
  box-shadow:
    0 1px 0 rgba(0,0,0,0.06),
    0 4px 6px -2px rgba(91, 70, 54, 0.18),
    0 8px 16px -8px rgba(91, 70, 54, 0.22),
    inset 1px 0 0 rgba(0,0,0,0.06);
  transform: rotate(-1.5deg);
  transition: transform 0.22s ease;
}

.book-row:hover .book-row-cover {
  transform: rotate(-2.5deg) translateY(-1px);
}

.book-row-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.book-row-cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: Georgia, serif;
  font-style: italic;
  font-size: 1.75rem;
  color: var(--primary);
  background:
    linear-gradient(135deg, #e8dcc2 0%, #d4c4a0 100%);
}

.book-row-info {
  flex-grow: 1;
  min-width: 0;
}

/* book-title and book-author defined once, used here + in profile */
.book-title {
  font-weight: 600;
  font-size: 1.1rem;
  margin-bottom: 0.2rem;
  color: var(--text);
  line-height: 1.3;
}

.book-author {
  color: var(--text-muted);
  font-size: 0.9rem;
}

.book-row-picker {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.9rem 1.2rem 0.9rem 1rem;
  text-decoration: none;
  color: inherit;
  flex-shrink: 0;
  position: relative;
}

.book-row-picker::before {
  content: '';
  position: absolute;
  left: 0;
  top: 18%;
  bottom: 18%;
  border-left: 1px dashed var(--border);
}

.book-row-picker-avatar {
  width: 62px;
  height: 62px;
  border-radius: 50%;
  object-fit: cover;
  box-shadow:
    0 0 0 2px #fefcf6,
    0 0 0 3px var(--border),
    0 2px 4px rgba(91, 70, 54, 0.15);
  transition: transform 0.22s ease, box-shadow 0.22s ease;
}

.book-row-picker:hover .book-row-picker-avatar {
  transform: scale(1.06) rotate(2deg);
  box-shadow:
    0 0 0 2px #fefcf6,
    0 0 0 3px var(--accent),
    0 4px 8px rgba(91, 70, 54, 0.2);
}

.book-row-picker-meta {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
  max-width: 90px;
}

.book-row-picker-label {
  font-size: 0.64rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--text-muted);
  margin-bottom: 0.15rem;
}

.book-row-picker-name {
  font-family: Georgia, 'Times New Roman', serif;
  font-style: italic;
  font-size: 1.05rem;
  font-weight: 400;
  color: var(--primary);
  letter-spacing: -0.01em;
}

/* Profile page reuses these standalone (no row wrapper, no picker) */
.profile-section .book-card {
  display: block;
  background: var(--bg-card);
  border-radius: var(--radius);
  border: 1px solid var(--border);
  padding: 1rem 1.25rem;
  text-decoration: none;
  transition: border-color 0.15s ease, transform 0.15s ease;
}

.profile-section .book-card:hover {
  border-color: var(--primary);
  transform: translateY(-1px);
}

/* Book Detail */
.back-link {
  display: inline-block;
  color: var(--text-muted);
  text-decoration: none;
  margin-bottom: 1.5rem;
  font-size: 0.95rem;
}

.back-link:hover {
  color: var(--primary);
}

.book-detail {
  display: flex;
  gap: 1.75rem;
  align-items: stretch;
  background: var(--bg-card);
  border-radius: var(--radius);
  padding: 2rem;
  border: 1px solid var(--border);
}

.book-detail-cover {
  flex-shrink: 0;
  width: 160px;
  aspect-ratio: 2 / 3;
}

.book-detail-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: calc(var(--radius) / 1.5);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  background: var(--bg);
}

.book-detail-cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: calc(var(--radius) / 1.5);
  background: linear-gradient(135deg, var(--bg) 0%, var(--border) 100%);
  color: var(--text-muted);
  font-size: 3rem;
  font-weight: 700;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
}

.book-detail-meta {
  flex-grow: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

@media (max-width: 600px) {
  .book-detail {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .book-detail-cover {
    width: 140px;
  }
  .book-detail-picker {
    justify-content: center;
  }
}

.book-detail-title {
  font-size: 1.75rem;
  font-weight: 700;
  margin-bottom: 0.25rem;
  color: var(--text);
}

.book-detail-author {
  font-size: 1.1rem;
  color: var(--text-muted);
  margin-bottom: 2rem;
}

.book-detail-picker {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding-top: 1.5rem;
  margin-top: auto;
  border-top: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 0.95rem;
}

.book-detail-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
}

a.book-detail-picker {
  text-decoration: none;
}

a.book-detail-picker:hover {
  color: var(--primary);
}

/* Book ratings */
.book-ratings {
  margin-top: 1.5rem;
  background: var(--bg-card);
  border-radius: var(--radius);
  padding: 1.5rem 2rem;
  border: 1px solid var(--border);
}

.ratings-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 1rem;
}

.ratings-header h2 {
  font-size: 1.1rem;
  color: var(--text);
}

.ratings-avg {
  font-size: 0.9rem;
  color: var(--text-muted);
}

.my-rating {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--border);
  margin-bottom: 0.75rem;
  flex-wrap: wrap;
}

.my-rating-label {
  font-size: 0.9rem;
  color: var(--text-muted);
}

.star-buttons {
  display: flex;
  align-items: center;
  gap: 0.15rem;
}

.star-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.75rem;
  line-height: 1;
  padding: 0.1rem 0.15rem;
  color: var(--border);
  transition: color 0.15s ease, transform 0.05s ease;
}

.star-btn.on {
  color: var(--accent);
}

.star-btn:hover {
  color: var(--accent);
  transform: scale(1.1);
}

.star-clear {
  margin-left: 0.5rem;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  font-size: 0.8rem;
  text-decoration: underline;
}

.star-clear:hover {
  color: var(--primary);
}

.ratings-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.rating-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0;
}

.rating-who {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  color: var(--text);
  text-decoration: none;
  font-size: 0.95rem;
}

.rating-who:hover {
  color: var(--primary);
}

.rating-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}

.rating-stars {
  display: inline-flex;
  gap: 0.05rem;
  font-size: 1.1rem;
  line-height: 1;
}

.star.on { color: var(--accent); }
.star.off { color: var(--border); }

.rating-empty {
  font-size: 0.85rem;
  color: var(--text-muted);
  font-style: italic;
}

.ratings-locked {
  margin-top: 0.5rem;
  padding: 0.75rem 0.9rem;
  background: var(--bg-card-hover);
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
  color: var(--text-muted);
  font-style: italic;
}

/* Profile */
.profile-header {
  text-align: center;
  margin-bottom: 2rem;
}

.profile-avatar {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 1rem;
}

.profile-name {
  font-size: 1.75rem;
  font-weight: 700;
  margin-bottom: 0.25rem;
}

.profile-stats {
  color: var(--text-muted);
}

.profile-section {
  margin-top: 2rem;
}

.profile-section h2 {
  font-size: 1.25rem;
  margin-bottom: 1rem;
  color: var(--text-muted);
}

.profile-empty {
  text-align: center;
  color: var(--text-muted);
  padding: 2rem;
}

/* Member List */
.member-list {
  display: flex;
  gap: -0.5rem;
}

.member-list .member-avatar {
  width: 32px;
  height: 32px;
  margin-left: -8px;
  border: 2px solid var(--bg-card);
}

.member-list .member-avatar:first-child {
  margin-left: 0;
}

/* Responsive */
@media (max-width: 768px) {
  .navbar {
    padding: 0.75rem 1rem;
    gap: 0.5rem;
  }

  .nav-logo {
    height: 32px;
  }

  .nav-links {
    gap: 0.5rem;
  }

  .nav-link {
    padding: 0.4rem 0.6rem;
    font-size: 0.85rem;
  }

  .nav-avatar {
    width: 32px;
    height: 32px;
  }

  .container {
    padding: 1rem;
  }

  .page-header h1 {
    font-size: 1.5rem;
  }

  .dashboard-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }

  .feature-card {
    padding: 1.25rem;
  }

  .feature-icon {
    font-size: 2rem;
  }

  .feature-title {
    font-size: 1.1rem;
  }
}

@media (max-width: 480px) {
  .navbar {
    flex-direction: column;
    align-items: stretch;
    padding: 0.75rem;
  }

  .nav-brand {
    justify-content: center;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid var(--border);
  }

  .nav-links {
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.25rem;
  }

  .nav-link {
    padding: 0.5rem 0.75rem;
  }

  .nav-user {
    order: -1;
  }

  .login-page {
    padding: 1rem;
    justify-content: flex-start;
    padding-top: 2rem;
  }

  .login-header {
    margin-bottom: 2rem;
  }

  .login-logo {
    max-width: 200px;
  }

  .login-header p {
    font-size: 1rem;
  }

  .member-grid {
    width: 95vw;
    max-width: 400px;
    gap: 1rem;
  }

  .login-logo {
    width: 140px;
    height: 140px;
  }

  .login-title {
    font-size: 1.5rem;
  }

  .login-page {
    padding: 2rem 1rem 1rem;
  }

  .login-header {
    margin-bottom: 1.5rem;
  }

  .modal {
    padding: 1.5rem;
    margin: 1rem;
    width: calc(100% - 2rem);
  }

  .modal-avatar {
    width: 50px;
    height: 50px;
  }

  .modal-title {
    font-size: 1.1rem;
  }

  .page-header {
    margin-bottom: 1.5rem;
  }

  .page-header h1 {
    font-size: 1.4rem;
  }

  .page-header p {
    font-size: 0.9rem;
  }

  .question-card {
    padding: 1.25rem;
  }

  .question-text {
    font-size: 1rem;
  }

  .rating-group {
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
  }

  .rating-value {
    width: 44px;
    height: 44px;
    font-size: 1.1rem;
  }

  .form-actions {
    flex-direction: column;
  }

  .form-actions .btn {
    width: 100%;
  }

  .btn-group {
    flex-direction: column;
  }

  .btn-group .btn {
    width: 100%;
  }

  .wrapped-hero {
    padding: 2rem 1rem;
  }

  .wrapped-title {
    font-size: 1.75rem;
  }

  .wrapped-subtitle {
    font-size: 1rem;
  }

  .wrapped-card {
    padding: 1.25rem;
  }

  .wrapped-question {
    font-size: 1.1rem;
  }

  .stat-value {
    font-size: 2.5rem;
  }

  .locked-card {
    padding: 2rem 1.5rem;
    margin: 2rem auto;
  }

  .locked-icon {
    font-size: 3rem;
  }

  .locked-card h1 {
    font-size: 1.25rem;
  }

  .admin-card {
    padding: 1.25rem;
  }

  .completion-table {
    font-size: 0.8rem;
  }

  .completion-table th,
  .completion-table td {
    padding: 0.5rem 0.25rem;
  }

  .progress-bar {
    width: 50px;
  }

  .progress-text {
    font-size: 0.75rem;
  }

  /* Books list on phones */
  .book-row-stamp {
    padding: 0 0.4rem 0 1rem;
  }

  .book-row-stamp-num {
    font-size: 1.85rem;
  }

  .book-row-stamp-no {
    font-size: 0.62rem;
  }

  .book-row-main {
    gap: 0.7rem;
    padding: 0.85rem 0.6rem 0.85rem 0.4rem;
  }

  .book-row-cover {
    width: 42px;
    height: 63px;
  }

  .book-row-cover-placeholder {
    font-size: 1.3rem;
  }

  .book-title {
    font-size: 0.98rem;
  }

  .book-author {
    font-size: 0.8rem;
  }

  .book-row-picker {
    gap: 0.55rem;
    padding: 0.75rem 0.9rem 0.75rem 0.7rem;
  }

  .book-row-picker-avatar {
    width: 50px;
    height: 50px;
  }

  .book-row-picker-label {
    font-size: 0.56rem;
    letter-spacing: 0.1em;
  }

  .book-row-picker-name {
    font-size: 0.92rem;
  }
}

/* Very narrow phones: collapse picker meta, keep face */
@media (max-width: 380px) {
  .book-row-picker-meta {
    display: none;
  }

  .book-row-picker {
    padding-right: 0.85rem;
  }

  .book-row::before {
    left: 9px;
  }

  .book-row-stamp {
    padding-left: 0.85rem;
  }
}`;
