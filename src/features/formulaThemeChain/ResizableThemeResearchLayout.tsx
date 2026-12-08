import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type SetStateAction,
} from "react";
import type { ThemeResearchRightView } from "../../application/formulaThemeChain/FormulaWorkspaceSession.js";

const LEFT_MIN = 200;
const CENTER_MIN = 260;
const RIGHT_MIN = 360;
const SEPARATOR = 8;

  type LayoutMode =
    | { readonly kind: "default" }
    | {
        readonly kind: "custom";
        readonly leftRatio: number;
        readonly centerRatio: number;
      };

interface ResizableThemeResearchLayoutProps {
  readonly left: ReactNode;
  readonly center: ReactNode;
  readonly right: ReactNode;
}

interface ThemeResearchLayoutState {
  readonly layoutMode: LayoutMode;
  readonly setLayoutMode: Dispatch<SetStateAction<LayoutMode>>;
  readonly rightPanelView: ThemeResearchRightView;
  readonly onRightPanelViewChange: (view: ThemeResearchRightView) => void;
}

const ThemeResearchLayoutStateContext = createContext<ThemeResearchLayoutState | null>(null);

export function ThemeResearchLayoutStateProvider({
  children,
  rightPanelView,
  onRightPanelViewChange,
}: {
  readonly children: ReactNode;
  readonly rightPanelView: ThemeResearchRightView;
  readonly onRightPanelViewChange: (view: ThemeResearchRightView) => void;
}) {
  const [layoutMode, setLayoutMode] = useState<LayoutMode>({ kind: "default" });
  return (
    <ThemeResearchLayoutStateContext.Provider
      value={{ layoutMode, setLayoutMode, rightPanelView, onRightPanelViewChange }}
    >
      {children}
    </ThemeResearchLayoutStateContext.Provider>
  );
}

export function useThemeResearchLayoutState() {
  return useContext(ThemeResearchLayoutStateContext);
}

export function ResizableThemeResearchLayout({
  left,
  center,
  right,
}: ResizableThemeResearchLayoutProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    separator: 1 | 2;
    pointerId: number;
    startX: number;
    startLeft: number;
    startCenter: number;
  } | null>(null);
  const [containerWidth, setContainerWidth] = useState(1280);
  const sharedState = useThemeResearchLayoutState();
  const [localLayoutMode, setLocalLayoutMode] = useState<LayoutMode>({ kind: "default" });
  const layoutMode = sharedState?.layoutMode ?? localLayoutMode;
  const setLayoutMode = sharedState?.setLayoutMode ?? setLocalLayoutMode;

  const calculateWidths = (
    width: number,
    mode: LayoutMode,
  ): { readonly left: number; readonly center: number; readonly right: number } => {
    const available = Math.max(0, width - SEPARATOR * 2);
    if (available < LEFT_MIN + CENTER_MIN + RIGHT_MIN) {
      return {
        left: LEFT_MIN,
        center: CENTER_MIN,
        right: RIGHT_MIN,
      };
    }

    const leftRatio = mode.kind === "default" ? 0.24 : mode.leftRatio;
    const centerRatio = mode.kind === "default" ? 0.32 : mode.centerRatio;
    let left = Math.max(LEFT_MIN, Math.min(leftRatio * available, available - CENTER_MIN - RIGHT_MIN));
    let center = Math.max(CENTER_MIN, Math.min(centerRatio * available, available - LEFT_MIN - RIGHT_MIN));

    if (left + center > available - RIGHT_MIN) {
      const rightTarget = available - LEFT_MIN - RIGHT_MIN;
      center = Math.min(center, rightTarget);
      left = available - center - RIGHT_MIN;
      left = Math.max(LEFT_MIN, left);
    }

    let right = available - left - center;
    if (right < RIGHT_MIN) {
      const deficit = RIGHT_MIN - right;
      const adjustable = Math.max(0, left - LEFT_MIN) + Math.max(0, center - CENTER_MIN);
      if (adjustable > 0) {
        const leftReduction = deficit * (Math.max(0, left - LEFT_MIN) / adjustable);
        left -= Math.min(leftReduction, left - LEFT_MIN);
        center -= deficit - Math.min(leftReduction, left - LEFT_MIN);
      }
      right = available - left - center;
    }

    left = Math.round(left);
    center = Math.round(center);
    right = available - left - center;
    if (right < RIGHT_MIN) {
      center -= RIGHT_MIN - right;
      right = available - left - center;
    }
    return { left, center, right };
  };

  useLayoutEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const update = () => {
      const width = element.clientWidth > 0 ? element.clientWidth : 1280;
      setContainerWidth((current) => Math.abs(current - width) > 0.5 ? width : current);
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      const width = entry?.contentRect.width > 0
        ? entry.contentRect.width
        : element.clientWidth;
      setContainerWidth((current) => Math.abs(current - width) > 0.5 ? width : current);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const effective = calculateWidths(containerWidth, layoutMode);
  const isStacked = containerWidth < LEFT_MIN + CENTER_MIN + RIGHT_MIN + SEPARATOR * 2;
  const effectiveLeft = effective.left;
  const effectiveCenter = effective.center;
  const availableWidth = containerWidth - SEPARATOR * 2;

  const clampWidths = (nextLeft: number, nextCenter: number) => {
    const clampedMode = calculateWidths(containerWidth, {
      kind: "custom",
      leftRatio: nextLeft / availableWidth,
      centerRatio: nextCenter / availableWidth,
    });
    return { left: clampedMode.left, center: clampedMode.center };
  };

  const setCustomWidths = (left: number, center: number) => {
    if (availableWidth <= 0) return;
    setLayoutMode({
      kind: "custom",
      leftRatio: left / availableWidth,
      centerRatio: center / availableWidth,
    });
  };

  const onPointerDown = (separator: 1 | 2, event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      separator,
      pointerId: event.pointerId,
      startX: event.clientX,
      startLeft: effectiveLeft,
      startCenter: effectiveCenter,
    };
  };

  const onPointerMove = (separator: 1 | 2, event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.separator !== separator || drag.pointerId !== event.pointerId) return;
    const delta = event.clientX - drag.startX;
    if (separator === 1) {
      const clamped = clampWidths(drag.startLeft + delta, drag.startCenter);
      setCustomWidths(clamped.left, clamped.center);
    } else {
      const clamped = clampWidths(drag.startLeft, drag.startCenter + delta);
      setCustomWidths(clamped.left, clamped.center);
    }
  };

  const endDrag = (separator: 1 | 2, event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.separator !== separator || drag.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
  };

  const restoreDefaults = () => {
    setLayoutMode({ kind: "default" });
  };

  const handleSeparatorKey = (
    separator: 1 | 2,
    event: KeyboardEvent<HTMLDivElement>,
  ) => {
    const step = event.shiftKey ? 40 : 12;
    let nextLeft = effectiveLeft;
    let nextCenter = effectiveCenter;
    if (event.key === "ArrowLeft") {
      if (separator === 1) nextLeft -= step;
      else nextCenter -= step;
    } else if (event.key === "ArrowRight") {
      if (separator === 1) nextLeft += step;
      else nextCenter += step;
    } else if (event.key === "Home") {
      if (separator === 1) nextLeft = LEFT_MIN;
      else nextCenter = CENTER_MIN;
    } else if (event.key === "End") {
      if (separator === 1) nextLeft = containerWidth - RIGHT_MIN - effectiveCenter - SEPARATOR * 2;
      else nextCenter = containerWidth - RIGHT_MIN - effectiveLeft - SEPARATOR * 2;
    } else if (event.key === "Enter") {
      restoreDefaults();
      return;
    } else {
      return;
    }
    event.preventDefault();
    const clamped = clampWidths(nextLeft, nextCenter);
    setCustomWidths(clamped.left, clamped.center);
  };

  const separatorProps = (separator: 1 | 2) => {
    const label = separator === 1
      ? "调整 Theme Chain 与步骤列表宽度"
      : "调整步骤列表与研究详情宽度";
    const now = separator === 1 ? effectiveLeft : effectiveCenter;
    const min = separator === 1 ? LEFT_MIN : CENTER_MIN;
    const max = separator === 1
      ? containerWidth - RIGHT_MIN - effectiveCenter - SEPARATOR * 2
      : containerWidth - RIGHT_MIN - effectiveLeft - SEPARATOR * 2;
    return {
      role: "separator",
      "aria-orientation": "vertical" as const,
      "aria-label": label,
      "aria-valuemin": min,
      "aria-valuemax": Math.max(min, max),
      "aria-valuenow": Math.max(min, Math.min(now, Math.max(min, max))),
      tabIndex: 0,
    };
  };

  return (
    <div
      ref={rootRef}
      className={`theme-research-resizable-grid${isStacked ? " is-stacked" : ""}`}
      style={{
        gridTemplateColumns: isStacked
          ? "minmax(0, 1fr)"
          : `${effectiveLeft}px ${SEPARATOR}px ${effectiveCenter}px ${SEPARATOR}px minmax(${RIGHT_MIN}px, 1fr)`,
      }}
    >
      <div className="theme-research-grid-pane">{left}</div>
      {!isStacked && <div
        {...separatorProps(1)}
        className="theme-research-resizer"
        onPointerDown={(event) => onPointerDown(1, event)}
        onPointerMove={(event) => onPointerMove(1, event)}
        onPointerUp={(event) => endDrag(1, event)}
        onPointerCancel={(event) => endDrag(1, event)}
        onKeyDown={(event) => handleSeparatorKey(1, event)}
        onDoubleClick={restoreDefaults}
      />}
      <div className="theme-research-grid-pane">{center}</div>
      {!isStacked && <div
        {...separatorProps(2)}
        className="theme-research-resizer"
        onPointerDown={(event) => onPointerDown(2, event)}
        onPointerMove={(event) => onPointerMove(2, event)}
        onPointerUp={(event) => endDrag(2, event)}
        onPointerCancel={(event) => endDrag(2, event)}
        onKeyDown={(event) => handleSeparatorKey(2, event)}
        onDoubleClick={restoreDefaults}
      />}
      <div className="theme-research-grid-pane">{right}</div>
    </div>
  );
}
