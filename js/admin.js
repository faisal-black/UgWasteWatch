// Initialize Lucide icons
lucide.createIcons();
// Dummy admin credentials (frontend-only simulation)
const admins = [
  {
    email: "fab@example.com",
    password: "fab123",
  },
];
const loginForm = document.getElementById("loginForm");
const errorBox = document.getElementById("errorMessage");
const errorText = document.getElementById("errorText");
// Handle Login
const loginHandle = async () => {
  const adminEmail = document.getElementById("email").value.trim();
  const adminPassword = document.getElementById("password").value.trim();
  // Hide old error
  errorBox.classList.add("hidden");
  // 1. Validate fields
  if (!adminEmail || !adminPassword) {
    errorText.innerText = "Please fill in both fields.";
    errorBox.classList.remove("hidden");
    return null;
  }
  // 2. Match credentials
  const foundAdmin = admins.find(
    (admin) => admin.email === adminEmail && admin.password === adminPassword
  );

  if (!foundAdmin) {
    errorText.innerText = "Invalid email or password.";
    errorBox.classList.remove("hidden");
    return null;
  }
  // 3. Login success → save session
  sessionStorage.setItem("isAdminLoggedIn", "true");
  // 4. Redirect to dashboard
  window.location.href = "dashboard.html";
  return foundAdmin;
};
// Form submit event
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  await loginHandle();
});
