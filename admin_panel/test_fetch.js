const originalFetch = window.fetch;
try {
  originalFetch("http://127.0.0.1:3000");
  console.log("Success");
} catch (e) {
  console.log("Error:", e.message);
}
