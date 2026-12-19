"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { go, routeOf, start, type Scenes } from "@/lib/proto";

/**
 * Runs the prototype's script on the React-rendered page: start() once, and go() on every route change.
 * It is mounted once in the root layout, so the background and the nav are never set up twice.
 */
export function Route({ scenes }: { scenes: Scenes }) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const first = useRef(true);
  const popped = useRef(false);
  const route = useRef(routeOf(pathname));

  useLayoutEffect(() => start(scenes, routeOf(location.pathname)), [scenes]);

  // Every route change starts at the top, before the new page is painted. The first load keeps where
  // the browser put it (a reload or an anchor), and back and forward keep the browser's own position.
  useLayoutEffect(() => {
    route.current = routeOf(pathname);
    go(route.current, scenes, { top: !first.current && !popped.current });
    first.current = false;
    popped.current = false;
  }, [pathname, scenes]);

  useEffect(() => {
    const onPop = () => { popped.current = true; };
    // A link to the page you are already on: the prototype's go() runs again, so the page fades in from the top.
    const onClick = (e: MouseEvent) => {
      popped.current = false;
      // no defaultPrevented check: Next's own link handler runs first and always prevents the default
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (!a || a.target === "_blank" || a.origin !== location.origin || a.hash) return;
      // A link written inside translated text (the privacy notice) is plain HTML: hand it to the router, so the page changes without a reload.
      if (a.hasAttribute("data-nav") && !e.defaultPrevented) { e.preventDefault(); router.push(a.pathname); }
      if (routeOf(a.pathname) === routeOf(location.pathname)) go(route.current, scenes, { wire: false });
    };
    addEventListener("popstate", onPop);
    document.addEventListener("click", onClick);
    return () => { removeEventListener("popstate", onPop); document.removeEventListener("click", onClick); };
  }, [scenes, router]);

  return null;
}
