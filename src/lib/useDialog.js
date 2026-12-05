import { useEffect, useRef } from "react";

// Shared behaviour for the product modals (FoodCard's ProductModal, which can
// open a second, nested copy of itself for a Set component):
// - the phone/browser Back button closes the top-most modal instead of
//   leaving the page (each open modal adds one history entry);
// - Escape closes the top-most modal;
// - focus moves into the modal, Tab stays inside it, and returns to whatever
//   opened it on close;
// - the page behind doesn't scroll while any modal is open.
// Only the top of the stack reacts, so closing a nested modal never closes
// the one underneath.
const stack = [];
let ignorePops = 0;
let listening = false;

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

function onPopState() {
  if (ignorePops > 0) {
    ignorePops -= 1;
    return;
  }
  const top = stack[stack.length - 1];
  if (top) {
    top.popped = true;
    top.close();
  }
}

function onKeyDown(e) {
  const top = stack[stack.length - 1];
  if (!top) return;
  if (e.key === "Escape") {
    e.preventDefault();
    top.close();
    return;
  }
  if (e.key === "Tab" && top.ref.current) {
    const items = [...top.ref.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (!top.ref.current.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
}

export function useDialog(ref, onClose) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // Survives React StrictMode's dev-only unmount/remount, so that remount
  // reuses this modal's one history entry instead of adding a second.
  const live = useRef(null);

  useEffect(() => {
    if (!listening) {
      window.addEventListener("popstate", onPopState);
      window.addEventListener("keydown", onKeyDown);
      listening = true;
    }

    let st = live.current;
    if (st && st.timer) {
      clearTimeout(st.timer);
      st.timer = null;
    } else {
      st = {
        entry: { ref, popped: false, close: () => onCloseRef.current() },
        opener: document.activeElement,
        timer: null,
      };
      live.current = st;
      // Keep the router's own state (its idx) so react-router stays in step.
      window.history.pushState({ ...(window.history.state || {}), bagelDaysModal: true }, "");
      document.documentElement.classList.add("modal-open");
      const box = ref.current;
      (box?.querySelector(FOCUSABLE) || box)?.focus({ preventScroll: true });
    }
    stack.push(st.entry);

    return () => {
      const i = stack.indexOf(st.entry);
      if (i !== -1) stack.splice(i, 1);
      // Finish closing on the next tick, unless StrictMode remounts first.
      st.timer = setTimeout(() => {
        live.current = null;
        // Closed by the X, the backdrop or Escape: drop the history entry
        // this modal added, without letting that Back close anything else.
        if (!st.entry.popped) {
          ignorePops += 1;
          window.history.back();
        }
        if (!stack.length) document.documentElement.classList.remove("modal-open");
        const { opener } = st;
        if (opener && typeof opener.focus === "function" && document.contains(opener)) {
          opener.focus({ preventScroll: true });
        }
      }, 0);
    };
  }, [ref]);
}
