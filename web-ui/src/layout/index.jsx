import { BrowserRouter as Router } from "react-router-dom";
import AppRouter from "./AppRouter";
import { NavigationBlockProvider } from "../utils-hooks/useNavigationBlocker";
import { ThemeProvider } from "../providers/ThemeProvider";

export default function Layout() {
  return (
    <Router>
      <NavigationBlockProvider>
        <ThemeProvider defaultTheme="system" storageKey="ngenux-ui-theme">
          <AppRouter />
        </ThemeProvider>
      </NavigationBlockProvider>
    </Router>
  );
}
