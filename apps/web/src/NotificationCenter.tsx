import { useCallback, useEffect, useRef, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';
type NotificationItem = {
  _id: string;
  type: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  resourceType: string;
  resourceId: string;
  isRead: boolean;
  createdAt: string;
};
type NotificationPage = { items: NotificationItem[]; unreadCount: number; pagination: { page: number; limit: number; total: number; totalPages: number } };
type Envelope<T> = { success: true; data: T } | { success: false; error: { message: string } };

async function request<T>(path: string, token: string, organizationId: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'X-Organization-Id': organizationId, 'Content-Type': 'application/json', ...init.headers },
  });
  const payload = await response.json() as Envelope<T>;
  if (!response.ok || !payload.success) throw new Error(payload.success ? 'Notification request failed.' : payload.error.message);
  return payload.data;
}

export function NotificationCenter({ token, organizationId }: { token: string; organizationId: string }) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const seenIds = useRef(new Set<string>());
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const page = await request<NotificationPage>('/notifications?limit=20', token, organizationId);
      seenIds.current = new Set(page.items.map((item) => item._id));
      setItems(page.items); setUnreadCount(page.unreadCount);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load notifications.'); }
    finally { setLoading(false); }
  }, [organizationId, token]);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    const controller = new AbortController();
    async function connect() {
      while (!controller.signal.aborted) {
        try {
          const response = await fetch(`${API_BASE}/notifications/stream`, {
            headers: { Authorization: `Bearer ${token}`, 'X-Organization-Id': organizationId, Accept: 'text/event-stream' },
            signal: controller.signal,
          });
          if (!response.ok || !response.body) throw new Error('Live notification stream is unavailable.');
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          while (!controller.signal.aborted) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const frames = buffer.split('\n\n');
            buffer = frames.pop() ?? '';
            for (const frame of frames) {
              const dataLine = frame.split('\n').find((line) => line.startsWith('data: '));
              if (!dataLine) continue;
              try {
                const notification = JSON.parse(dataLine.slice(6)) as NotificationItem;
                if (!seenIds.current.has(notification._id)) {
                  seenIds.current.add(notification._id);
                  setItems((current) => [{ ...notification, isRead: false }, ...current].slice(0, 20));
                  setUnreadCount((current) => current + 1);
                }
              } catch { /* Ignore malformed event frames and keep the stream alive. */ }
            }
          }
        } catch (reason) {
          if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Live notification stream disconnected.');
        }
        if (!controller.signal.aborted) {
          await refresh();
          await new Promise((resolve) => setTimeout(resolve, 2000));
        }
      }
    }
    void connect();
    return () => controller.abort();
  }, [organizationId, refresh, token]);

  async function markRead(id: string) {
    try {
      const updated = await request<NotificationItem>(`/notifications/${id}/read`, token, organizationId, { method: 'PATCH' });
      setItems((current) => current.map((item) => item._id === id ? updated : item));
      setUnreadCount((current) => Math.max(0, current - (items.find((item) => item._id === id)?.isRead ? 0 : 1)));
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update notification.'); }
  }
  async function markAllRead() {
    try {
      await request('/notifications/read-all', token, organizationId, { method: 'PATCH' });
      setItems((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not mark notifications read.'); }
  }

  return <section className="notification-center">
    <div className="notification-heading">
      <div><span className="eyebrow">LIVE OPERATIONS FEED</span><h3>Notifications <span className="unread-count">{unreadCount}</span></h3></div>
      <div className="notification-actions"><span className="live-indicator"><i /> LIVE</span><button type="button" className="secondary-action" onClick={markAllRead} disabled={unreadCount === 0}>Mark all read</button></div>
    </div>
    {error && <p className="feedback error">{error}</p>}
    {loading && items.length === 0 && <p className="muted">Loading notifications…</p>}
    {!loading && items.length === 0 && <p className="muted">No operational notifications yet. New IROPS events will appear here.</p>}
    <div className="notification-list">
      {items.map((item) => <article className={`notification-item ${item.isRead ? 'is-read' : 'is-unread'}`} key={item._id}>
        <span className={`notification-severity severity-${item.severity}`} />
        <div className="notification-copy"><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()} · {item.type.replaceAll('_', ' ')}</small></div>
        {!item.isRead && <button type="button" className="mark-read" onClick={() => void markRead(item._id)}>Mark read</button>}
      </article>)}
    </div>
  </section>;
}
