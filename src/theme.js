// Applies the saved theme before first paint. Light is the default whatever the browser prefers;
// dark is a choice the user makes with the button in the header.
try {
  if (localStorage.getItem("hamesh:theme") === "dark") document.documentElement.dataset.theme = "dark";
} catch {
  /* storage blocked: stay light */
}
