"use client";

import { useState, useEffect, useRef, useCallback, memo } from "react";

// =============================================================================
// Types & Constants
// =============================================================================

type Mode = "closed" | "modal" | "docked";
type Position = "bottom-right" | "bottom-left" | "top-right" | "top-left";

const POSITION_STYLES: Record<Position, React.CSSProperties> = {
  "bottom-right": { bottom: 12, right: 12 },
  "bottom-left": { bottom: 12, left: 12 },
  "top-right": { top: 12, right: 12 },
  "top-left": { top: 12, left: 12 },
};

const CONFIG = {
  MIN_DOCK_HEIGHT: 200,
  MAX_DOCK_HEIGHT_RATIO: 0.8,
  DEFAULT_DOCK_HEIGHT: 350,
  HEIGHT_TOLERANCE: 2,
  Z_INDEX: 9999,
} as const;

// =============================================================================
// Styles (injected once)
// =============================================================================

const STYLES = `
.ai-devtools {
  position: fixed;
  z-index: ${CONFIG.Z_INDEX - 1};
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #171717;
  box-shadow: 0 2px 10px rgba(0,0,0,0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  cursor: pointer;
  transition: all 0.15s ease;
}
.ai-devtools:hover {
  transform: scale(1.05);
  box-shadow: 0 4px 14px rgba(0,0,0,0.5);
}
.ai-devtools-btn {
  width: 28px;
  height: 28px;
  color: #888;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  transition: all 0.1s;
  border: none;
  background: transparent;
  cursor: pointer;
}
.ai-devtools-btn:hover { color: #fff; background: rgba(255,255,255,0.1); }
.ai-devtools-resize-handle {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 8px;
  cursor: ns-resize;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ai-devtools-resize-handle::before {
  content: '';
  width: 48px;
  height: 4px;
  border-radius: 2px;
  background: rgba(255,255,255,0.2);
  transition: background 0.15s, width 0.15s;
}
.ai-devtools-resize-handle:hover::before { background: rgba(255,255,255,0.4); width: 64px; }
.ai-devtools-resize-handle.dragging::before { background: #3b82f6; width: 80px; }
@keyframes ai-devtools-fade-in { from { opacity: 0 } to { opacity: 1 } }
@keyframes ai-devtools-modal-in { from { opacity: 0; transform: scale(0.98) translateY(10px) } to { opacity: 1; transform: scale(1) translateY(0) } }
@keyframes ai-devtools-slide-up { from { transform: translateY(100%) } to { transform: translateY(0) } }
@keyframes ai-devtools-dock-from-modal { from { opacity: 0 } to { opacity: 1 } }
`;

// =============================================================================
// Icons (single component with type prop)
// =============================================================================

type IconType = "sparkle" | "dock" | "modal" | "external" | "close";

const Icon = memo(function Icon({
  type,
  size = 14,
}: {
  type: IconType;
  size?: number;
}) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (type) {
    case "sparkle":
      return (
        <svg {...props} stroke="none">
          <path
            d="M12 2L13.09 8.26L19 9L13.09 9.74L12 16L10.91 9.74L5 9L10.91 8.26L12 2Z"
            fill="white"
          />
          <path
            d="M18 14L18.62 17.38L22 18L18.62 18.62L18 22L17.38 18.62L14 18L17.38 17.38L18 14Z"
            fill="white"
            opacity={0.5}
          />
        </svg>
      );
    case "dock":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <line x1="3" y1="15" x2="21" y2="15" />
        </svg>
      );
    case "modal":
      return (
        <svg {...props}>
          <rect x="5" y="4" width="14" height="16" rx="2" />
        </svg>
      );
    case "external":
      return (
        <svg {...props}>
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
          <polyline points="15 3 21 3 21 9" />
          <line x1="10" y1="14" x2="21" y2="3" />
        </svg>
      );
    case "close":
      return (
        <svg {...props}>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );
  }
});

// =============================================================================
// Hooks
// =============================================================================

/** Inject styles into document head once */
function useInjectStyles() {
  useEffect(() => {
    if (document.getElementById("ai-devtools-styles")) return;
    const style = document.createElement("style");
    style.id = "ai-devtools-styles";
    style.textContent = STYLES;
    document.head.appendChild(style);
  }, []);
}

/** Handle keyboard shortcuts */
function useKeyboardShortcuts(mode: Mode, setMode: (m: Mode) => void) {
  useEffect(() => {
    if (mode === "closed") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMode("closed");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, setMode]);
}

/** Handle body overflow for modal */
function useBodyOverflow(mode: Mode) {
  useEffect(() => {
    document.body.style.overflow = mode === "modal" ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mode]);
}

/** Handle resize dragging */
function useResize(dockHeight: number, setDockHeight: (h: number) => void) {
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef({ startY: 0, startHeight: 0 });

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setIsDragging(true);
      dragState.current = { startY: e.clientY, startHeight: dockHeight };
      document.body.style.cursor = "ns-resize";
      document.body.style.userSelect = "none";
    },
    [dockHeight],
  );

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaY = dragState.current.startY - e.clientY;
      const maxHeight = window.innerHeight * CONFIG.MAX_DOCK_HEIGHT_RATIO;
      const newHeight = Math.min(
        maxHeight,
        Math.max(
          CONFIG.MIN_DOCK_HEIGHT,
          dragState.current.startHeight + deltaY,
        ),
      );
      setDockHeight(newHeight);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, setDockHeight]);

  return { isDragging, handleMouseDown };
}

/** Constrain viewport height when docked */
function useViewportConstraint(mode: Mode, dockHeight: number) {
  useEffect(() => {
    if (mode !== "docked") {
      // Cleanup
      document.documentElement.classList.remove("ai-devtools-docked");
      document.getElementById("ai-devtools-dock-styles")?.remove();

      // Restore modified elements
      document
        .querySelectorAll<HTMLElement>("[data-ai-devtools-modified]")
        .forEach((el) => {
          el.style.height = el.dataset.aiDevtoolsOriginalHeight || "";
          el.style.maxHeight = el.dataset.aiDevtoolsOriginalMaxHeight || "";
          delete el.dataset.aiDevtoolsModified;
          delete el.dataset.aiDevtoolsOriginalHeight;
          delete el.dataset.aiDevtoolsOriginalMaxHeight;
        });
      return;
    }

    const availableHeight = window.innerHeight - dockHeight;
    const availableHeightCss = `calc(100vh - ${dockHeight}px)`;

    // Inject dynamic CSS
    let style = document.getElementById(
      "ai-devtools-dock-styles",
    ) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement("style");
      style.id = "ai-devtools-dock-styles";
      document.head.appendChild(style);
    }
    style.textContent = `
      :root { --ai-devtools-available-height: ${availableHeightCss}; --ai-devtools-dock-height: ${dockHeight}px; }
      html.ai-devtools-docked, html.ai-devtools-docked body {
        height: ${availableHeightCss} !important;
        max-height: ${availableHeightCss} !important;
        overflow: hidden !important;
      }
      html.ai-devtools-docked body > *:not([data-ai-devtools]) {
        max-height: 100% !important;
        overflow: hidden !important;
      }
    `;
    document.documentElement.classList.add("ai-devtools-docked");

    // Find elements with viewport height using TreeWalker (faster than recursion)
    const viewportHeight = window.innerHeight;
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_ELEMENT,
      {
        acceptNode: (node) => {
          const el = node as HTMLElement;
          // Skip devtools elements and already modified
          if (
            el.closest("[data-ai-devtools]") ||
            el.dataset.aiDevtoolsModified
          ) {
            return NodeFilter.FILTER_REJECT;
          }
          // Skip invisible elements
          if (el.offsetParent === null && el !== document.body) {
            return NodeFilter.FILTER_SKIP;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      },
    );

    const elementsToFix: HTMLElement[] = [];
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const el = node as HTMLElement;
      const height = el.getBoundingClientRect().height;
      if (Math.abs(height - viewportHeight) <= CONFIG.HEIGHT_TOLERANCE) {
        elementsToFix.push(el);
      }
    }

    // Batch DOM updates
    requestAnimationFrame(() => {
      elementsToFix.forEach((el) => {
        el.dataset.aiDevtoolsModified = "true";
        el.dataset.aiDevtoolsOriginalHeight = el.style.height || "";
        el.dataset.aiDevtoolsOriginalMaxHeight = el.style.maxHeight || "";
        el.style.setProperty("height", `${availableHeight}px`, "important");
        el.style.setProperty("max-height", `${availableHeight}px`, "important");
      });
    });

    // Watch for new elements (debounced)
    let timeout: ReturnType<typeof setTimeout>;
    const observer = new MutationObserver(() => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        const newWalker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_ELEMENT,
          {
            acceptNode: (n) => {
              const el = n as HTMLElement;
              if (
                el.closest("[data-ai-devtools]") ||
                el.dataset.aiDevtoolsModified
              ) {
                return NodeFilter.FILTER_REJECT;
              }
              if (el.offsetParent === null) return NodeFilter.FILTER_SKIP;
              return NodeFilter.FILTER_ACCEPT;
            },
          },
        );
        let n: Node | null;
        while ((n = newWalker.nextNode())) {
          const el = n as HTMLElement;
          const h = el.getBoundingClientRect().height;
          if (Math.abs(h - viewportHeight) <= CONFIG.HEIGHT_TOLERANCE) {
            el.dataset.aiDevtoolsModified = "true";
            el.dataset.aiDevtoolsOriginalHeight = el.style.height || "";
            el.dataset.aiDevtoolsOriginalMaxHeight = el.style.maxHeight || "";
            el.style.setProperty("height", `${availableHeight}px`, "important");
            el.style.setProperty(
              "max-height",
              `${availableHeight}px`,
              "important",
            );
          }
        }
      }, 100);
    });

    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      clearTimeout(timeout);
      observer.disconnect();
    };
  }, [mode, dockHeight]);
}

// =============================================================================
// Components
// =============================================================================

const Header = memo(function Header({
  mode,
  setMode,
  devtoolsUrl,
}: {
  mode: Mode;
  setMode: (m: Mode) => void;
  devtoolsUrl: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 12px",
        height: 44,
        borderBottom: "1px solid rgba(255,255,255,0.1)",
        backgroundColor: "#000",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Icon type="sparkle" size={14} />
        <span style={{ fontSize: 13, fontWeight: 500, color: "#fff" }}>
          AI SDK Devtools
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
        <button
          onClick={() => setMode(mode === "modal" ? "docked" : "modal")}
          className="ai-devtools-btn"
          title={mode === "modal" ? "Dock to bottom" : "Open as modal"}
        >
          <Icon type={mode === "modal" ? "dock" : "modal"} />
        </button>

        <a
          href={devtoolsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ai-devtools-btn"
          title="Open in new tab"
        >
          <Icon type="external" />
        </a>

        <button
          onClick={() => setMode("closed")}
          className="ai-devtools-btn"
          title="Close (Esc)"
        >
          <Icon type="close" />
        </button>
      </div>
    </div>
  );
});

const PANEL_STYLES = {
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  backgroundColor: "#000",
} as const;

// =============================================================================
// Main Component
// =============================================================================

interface AIDevtoolsProps {
  devtoolsUrl?: string;
  position?: Position;
}

/**
 * AIDevtools - AI SDK devtools
 *
 * Features:
 * - Modal mode: floating overlay
 * - Docked mode: fixed to bottom, compresses page content (like Chrome DevTools)
 * - Resizable height in docked mode
 * - Framework-agnostic viewport constraint (works with any CSS approach)
 *
 * @example
 * <AIDevtools />
 * <AIDevtools devtoolsUrl="http://localhost:3001" position="bottom-left" />
 */
export function AIDevtools({
  devtoolsUrl = "http://localhost:4983",
  position = "bottom-left",
}: AIDevtoolsProps) {
  const [mode, setMode] = useState<Mode>("closed");
  const [prevMode, setPrevMode] = useState<Mode>("closed");
  const [isVisible, setIsVisible] = useState(false);
  const [dockHeight, setDockHeight] = useState<number>(
    CONFIG.DEFAULT_DOCK_HEIGHT,
  );

  // Track previous mode for animation purposes
  const handleSetMode = useCallback(
    (newMode: Mode) => {
      setPrevMode(mode);
      setMode(newMode);
    },
    [mode],
  );

  // Hooks
  useInjectStyles();
  useKeyboardShortcuts(mode, handleSetMode);
  useBodyOverflow(mode);
  useViewportConstraint(mode, dockHeight);
  const { isDragging, handleMouseDown } = useResize(dockHeight, setDockHeight);

  // Determine animation for docked mode based on where we came from
  const dockAnimation =
    prevMode === "modal"
      ? "ai-devtools-dock-from-modal 0.15s ease-out forwards"
      : "ai-devtools-slide-up 0.2s ease-out forwards";

  // Animate in
  useEffect(() => {
    const t = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  // Only in development
  if (process.env.NODE_ENV !== "development") return null;

  return (
    <>
      {mode === "closed" && (
        <button
          className="ai-devtools"
          onClick={() => handleSetMode("modal")}
          style={{
            ...POSITION_STYLES[position],
            opacity: isVisible ? 1 : 0,
            transform: isVisible ? undefined : "translateY(8px)",
          }}
          aria-label="Open AI SDK Devtools"
          title="AI SDK Devtools"
        >
          <Icon type="sparkle" size={16} />
        </button>
      )}

      {mode === "modal" && (
        <div
          data-ai-devtools
          onClick={() => handleSetMode("closed")}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: CONFIG.Z_INDEX,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "rgba(0,0,0,0.5)",
              backdropFilter: "blur(2px)",
              animation: "ai-devtools-fade-in 0.15s ease-out forwards",
            }}
          />
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "relative",
              width: "100%",
              maxWidth: 1100,
              height: "85vh",
              borderRadius: 12,
              boxShadow:
                "0 0 0 1px rgba(255,255,255,0.1), 0 16px 48px rgba(0,0,0,0.6)",
              overflow: "hidden",
              animation: "ai-devtools-modal-in 0.2s ease-out forwards",
              ...PANEL_STYLES,
            }}
          >
            <Header
              mode={mode}
              setMode={handleSetMode}
              devtoolsUrl={devtoolsUrl}
            />
            <iframe
              src={devtoolsUrl}
              title="AI SDK Devtools"
              allow="clipboard-read; clipboard-write"
              style={{
                width: "100%",
                height: "calc(100% - 44px)",
                border: "none",
                backgroundColor: "#000",
              }}
            />
          </div>
        </div>
      )}

      {mode === "docked" && (
        <div
          data-ai-devtools
          style={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            height: dockHeight,
            zIndex: CONFIG.Z_INDEX,
            boxShadow:
              "0 -1px 0 rgba(255,255,255,0.1), 0 -8px 32px rgba(0,0,0,0.4)",
            animation: dockAnimation,
            ...PANEL_STYLES,
          }}
        >
          <div
            className={`ai-devtools-resize-handle${
              isDragging ? " dragging" : ""
            }`}
            onMouseDown={handleMouseDown}
          />
          <Header mode={mode} setMode={setMode} devtoolsUrl={devtoolsUrl} />
          <iframe
            src={devtoolsUrl}
            title="AI SDK Devtools"
            allow="clipboard-read; clipboard-write"
            style={{
              width: "100%",
              height: "calc(100% - 44px)",
              border: "none",
              backgroundColor: "#000",
            }}
          />
        </div>
      )}
    </>
  );
}
