const originalFetch = window.fetch;
try {
  originalFetch("https://bn-app-qrrp.onrender.com");
  console.log("Success");
} catch (e) {
  console.log("Error:", e.message);
}
