"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Inbox } from "lucide-react";
import { toast } from "sonner";
import { apiEnvelope, getErrorMessage } from "@/lib/api";
import type { NotificationItem } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

/** Broadcast this event after an action that may create a notification to refresh the bell immediately. */
export const NOTIFY_EVENT = "smartwaste:notify";
export function pingNotifications() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(NOTIFY_EVENT));
}

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [busyAll, setBusyAll] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiEnvelope<NotificationItem[]>("/api/notifications?limit=12");
      setItems(res.data || []);
      setUnread(res.unreadCount ?? (res.data || []).filter((n) => !n.isRead).length);
    } catch {
      // Silent — the bell should never block the page
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), 30_000);
    const onRefresh = () => void load();
    window.addEventListener(NOTIFY_EVENT, onRefresh);
    return () => {
      clearInterval(id);
      window.removeEventListener(NOTIFY_EVENT, onRefresh);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openItem = async (n: NotificationItem) => {
    if (!n.isRead) {
      setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      try {
        await apiEnvelope(`/api/notifications/${n._id}/read`, { method: "PATCH" });
      } catch {
        // ignore
      }
    }
    setOpen(false);
    if (n.link) router.push(n.link);
  };

  const readAll = async () => {
    if (unread === 0 || busyAll) return;
    setBusyAll(true);
    try {
      await apiEnvelope("/api/notifications/read-all", { method: "POST" });
      setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
      setUnread(0);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyAll(false);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open) void load();
        }}
        className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink transition hover:bg-cream"
        aria-label={unread > 0 ? `Notifications (${unread} unread)` : "Notifications"}
        aria-expanded={open}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#0F6B46] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-cream">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-ink">Notifications</p>
              <p className="text-[11px] text-muted">{unread > 0 ? `${unread} unread` : "You're all caught up"}</p>
            </div>
            <button
              type="button"
              onClick={readAll}
              disabled={unread === 0 || busyAll}
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#0F6B46] transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          </div>
          <div className="max-h-[380px] overflow-y-auto">
            {!loaded ? (
              <div className="space-y-2 p-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton-shimmer h-14 rounded-xl" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-cream text-[#0F6B46]">
                  <Inbox className="h-5 w-5" />
                </span>
                <p className="text-sm font-medium text-ink">No notifications yet</p>
                <p className="text-xs text-muted">Updates about your requests and payments will appear here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {items.map((n) => (
                  <li key={n._id}>
                    <button
                      type="button"
                      onClick={() => void openItem(n)}
                      className={cn(
                        "flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-cream/70",
                        !n.isRead && "bg-emerald-50/50"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                          n.isRead ? "bg-transparent" : "bg-[#0F6B46]"
                        )}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={cn("truncate text-[13px]", n.isRead ? "font-medium text-ink" : "font-semibold text-ink")}>
                            {n.title}
                          </span>
                          <span className="shrink-0 text-[10px] text-muted">{timeAgo(n.createdAt)}</span>
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted">{n.message}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
