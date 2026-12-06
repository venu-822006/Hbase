import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import CommandPalette from "./CommandPalette";

export default function Layout() {
  const location = useLocation();
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("crm_theme") || "light";
  });
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("crm_theme", theme);
  }, [theme]);

  // Global keyboard shortcut: Cmd+K / Ctrl+K / '/' / Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (e.key === "Escape") {
        setSidebarOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className={`app-shell ${theme === "dark" ? "theme-dark" : "theme-light"}`}>
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="app-main-viewport">
        <Topbar
          theme={theme}
          setTheme={setTheme}
          onToggleSidebar={() => setSidebarOpen((o) => !o)}
          onOpenPalette={() => setPaletteOpen(true)}
          onSyncSuccess={() => {
            window.dispatchEvent(new Event("crm_data_synced"));
          }}
        />

        <main className="app-page-container">
          <div key={location.pathname} className="route-transition-stage">
            <Outlet />
          </div>
        </main>

        <footer className="app-footer">
          <div className="footer-left">
            <span><b>Apex Commerce Cloud</b> · Unified Enterprise CRM & SRM Suite</span>
            <span className="dot-divider">•</span>
            <span>Apache HBase 2.5 · Hadoop HDFS · Spark MLlib</span>
          </div>
          <div className="footer-right">
            <span className="footer-status-tag">7 HBase Tables · 5,721 Accounts</span>
            <span className="footer-status-tag">7 Suppliers · 7,517 RMA Cases</span>
          </div>
        </footer>
      </div>

      {/* Universal Command Palette */}
      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        theme={theme}
        setTheme={setTheme}
        onSync={() => window.dispatchEvent(new Event("crm_data_synced"))}
      />
    </div>
  );
}
