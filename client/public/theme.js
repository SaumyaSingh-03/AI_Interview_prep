// Runs before CSS and React so the initial paint respects this browser's preference.
try {
  const choice = localStorage.getItem('rehearsal-theme')
  if (choice === 'light' || choice === 'dark') globalThis.document.documentElement.dataset.theme = choice
} catch { /* Storage disabled. CSS follows the system. */ }
