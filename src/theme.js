// Runs before first paint. Light is the default whatever the browser prefers; dark is a choice the
// user makes with the button in the header. Someone with saved numbers sees nothing until app.js has
// drawn their report, instead of a flash of the first-visit page.
try {
  if (localStorage.getItem("hamesh:theme") === "dark") document.documentElement.dataset.theme = "dark";
  if (localStorage.getItem("hamesh:v1")) document.documentElement.dataset.booting = "";
} catch {
  /* storage blocked: stay light */
}
