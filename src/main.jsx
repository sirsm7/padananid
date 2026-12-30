import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans/700.css";
import "./index.css";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import ToastProvider from "./components/ToastProvider.jsx";
import App from "./App.jsx";

const THEME_STORAGE_KEY = "padananid-theme";

function applyInitialTheme() {
  let isDark = false;
  try {
    isDark = window.localStorage.getItem(THEME_STORAGE_KEY) === "dark";
  } catch {
    isDark = false;
  }
  document.documentElement.classList.toggle("dark", isDark);
}

applyInitialTheme();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <ToastProvider>
        <App />
      </ToastProvider>
    </ErrorBoundary>
  </StrictMode>,
);
