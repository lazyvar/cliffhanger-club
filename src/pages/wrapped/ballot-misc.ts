import { User } from '../../auth';

function shell(inner: string, user: User, isAdmin: boolean): string {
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
  <div class="container">${inner}</div>
</body>
</html>`;
}

export function ballotClosedPage(user: User, isAdmin: boolean): string {
  return shell(`
    <div class="ballot-card-msg">
      <h1>The ballot isn't open yet</h1>
      <p>Once the admin opens this year's ballot, you'll be able to fill it out here.</p>
    </div>
  `, user, isAdmin);
}

export function ballotSubmittedPage(user: User, isAdmin: boolean, allSubmitted: boolean): string {
  return shell(`
    <div class="ballot-card-msg">
      <h1>✓ Ballot submitted</h1>
      <p>${allSubmitted
        ? 'Everyone has submitted! The admin can unlock the reveal whenever you\'re ready to watch together.'
        : 'Waiting for the rest of the club to submit theirs.'}</p>
    </div>
  `, user, isAdmin);
}

export function ballotEmptyPoolPage(user: User, isAdmin: boolean, year: number): string {
  return shell(`
    <div class="ballot-card-msg">
      <h1>No books to vote on yet</h1>
      <p>The ${year} reading pool is empty — completed books for ${year} need to be set up before the ballot can be filled.</p>
      ${isAdmin ? '<p><a href="/admin/wrapped">Open the wrapped admin →</a></p>' : ''}
    </div>
  `, user, isAdmin);
}
