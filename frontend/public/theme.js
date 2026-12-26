// Runs before the first paint so the saved theme never flashes. A separate file keeps the content security policy strict.
try {
  var saved = localStorage.getItem("fiveplate-theme");
  if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
} catch (error) {
  /* storage can be blocked; the default theme stays */
}
