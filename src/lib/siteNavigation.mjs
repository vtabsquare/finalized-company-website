// Browser history changes must notify React, even for routes that share the same tab.
const routeChange = 'vtab:site-path-change';

export function getSitePath() {
  return window.location.pathname.replace(/\/$/, '') || '/';
}

export function subscribeToSitePath(onChange) {
  window.addEventListener(routeChange, onChange);
  window.addEventListener('popstate', onChange);
  return () => {
    window.removeEventListener(routeChange, onChange);
    window.removeEventListener('popstate', onChange);
  };
}

export function pushSitePath(path, state) {
  window.history.pushState(state, '', path);
  window.dispatchEvent(new Event(routeChange));
}
