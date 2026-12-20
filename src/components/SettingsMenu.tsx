import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

interface SettingsMenuProps {
  readonly openerRef: RefObject<HTMLButtonElement | null>;
  readonly onOpenBibleVersions: (() => void) | null;
}

export function SettingsMenu({
  openerRef,
  onOpenBibleVersions,
}: SettingsMenuProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [interfaceOpen, setInterfaceOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 12 });
  const menuRef = useRef<HTMLDivElement>(null);
  const firstItemRef = useRef<HTMLButtonElement>(null);
  const secondItemRef = useRef<HTMLButtonElement>(null);
  const interfaceDialogRef = useRef<HTMLDialogElement>(null);

  const closeMenu = (restoreFocus = true) => {
    setMenuOpen(false);
    if (restoreFocus) {
      openerRef.current?.focus({ preventScroll: true });
    }
  };

  useLayoutEffect(() => {
    if (!menuOpen) return;
    const positionMenu = () => {
      const opener = openerRef.current;
      const menu = menuRef.current;
      if (!opener || !menu) return;
      const openerRect = opener.getBoundingClientRect();
      const menuWidth = Math.min(220, window.innerWidth - 24);
      const left = Math.max(
        12,
        Math.min(
          openerRect.right - menuWidth,
          window.innerWidth - menuWidth - 12,
        ),
      );
      const belowTop = openerRect.bottom + 6;
      const aboveTop = openerRect.top - menu.offsetHeight - 6;
      const top = belowTop + menu.offsetHeight <= window.innerHeight - 12
        ? belowTop
        : Math.max(12, aboveTop);
      setMenuPosition({ top, left });
    };
    positionMenu();
    window.addEventListener("resize", positionMenu);
    window.addEventListener("scroll", positionMenu, true);
    return () => {
      window.removeEventListener("resize", positionMenu);
      window.removeEventListener("scroll", positionMenu, true);
    };
  }, [menuOpen, openerRef]);

  useEffect(() => {
    if (!menuOpen) return;
    firstItemRef.current?.focus({ preventScroll: true });

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (
        openerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setMenuOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        openerRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, openerRef]);

  useEffect(() => {
    if (interfaceOpen && interfaceDialogRef.current &&
        !interfaceDialogRef.current.open) {
      interfaceDialogRef.current.showModal();
    }
  }, [interfaceOpen]);

  const closeInterface = () => {
    interfaceDialogRef.current?.close();
    setInterfaceOpen(false);
    openerRef.current?.focus({ preventScroll: true });
  };

  const handleMenuItemKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
  ) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp" ||
        event.key === "Home" || event.key === "End") {
      event.preventDefault();
      if (event.key === "Home") {
        firstItemRef.current?.focus();
      } else if (event.key === "End") {
        secondItemRef.current?.focus();
      } else if (event.key === "ArrowDown") {
        if (document.activeElement === firstItemRef.current) {
          secondItemRef.current?.focus();
        } else {
          firstItemRef.current?.focus();
        }
      } else if (document.activeElement === secondItemRef.current) {
        firstItemRef.current?.focus();
      } else {
        secondItemRef.current?.focus();
      }
    }
  };

  return (
    <>
      <button
        ref={openerRef}
        type="button"
        className="settings-menu-button"
        aria-haspopup="menu"
        aria-controls="settings-menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setMenuOpen(true);
          }
        }}
      >
        设置 ▾
      </button>
      {menuOpen && createPortal(
        <div
          ref={menuRef}
          id="settings-menu"
          className="settings-menu-popover"
          role="menu"
          aria-label="设置"
          style={{
            top: menuPosition.top,
            left: menuPosition.left,
          }}
        >
          <div className="settings-menu-heading" role="presentation">设置</div>
          <button
            ref={firstItemRef}
            type="button"
            role="menuitem"
            disabled={onOpenBibleVersions === null}
            onClick={() => {
              setMenuOpen(false);
              onOpenBibleVersions?.();
            }}
            onKeyDown={handleMenuItemKeyDown}
          >
            圣经版本管理
          </button>
          <button
            ref={secondItemRef}
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              setInterfaceOpen(true);
            }}
            onKeyDown={handleMenuItemKeyDown}
          >
            界面管理
          </button>
        </div>,
        document.body,
      )}
      {interfaceOpen && (
        <dialog
          ref={interfaceDialogRef}
          className="interface-settings-dialog"
          aria-labelledby="interface-settings-title"
          onCancel={(event) => {
            event.preventDefault();
            closeInterface();
          }}
        >
          <h2 id="interface-settings-title">界面管理</h2>
          <fieldset>
            <legend>界面语言</legend>
            <label>
              <input type="radio" name="interface-language" checked readOnly />
              简体中文
              <small>当前界面语言</small>
            </label>
            <label>
              <input type="radio" name="interface-language" disabled />
              English
              <small>即将提供</small>
            </label>
          </fieldset>
          <button type="button" onClick={closeInterface}>关闭</button>
        </dialog>
      )}
    </>
  );
}
