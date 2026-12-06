import { Bell, CheckCheck, Trash2, X } from 'lucide-react';
import type { AppNotificationItem } from '../types';
import { formatTimeAgo } from '../utils/format';

interface NotificationCenterModalProps {
  notifications: AppNotificationItem[];
  permissionState: 'granted' | 'denied' | 'prompt';
  onRequestPermission: () => Promise<void>;
  onSendTestNotification: () => Promise<void>;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onClose: () => void;
}

export function NotificationCenterModal({
  notifications,
  permissionState,
  onRequestPermission,
  onSendTestNotification,
  onMarkAllRead,
  onClearAll,
  onClose,
}: NotificationCenterModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Notification Center"
    >
      <div className="modal-card">
        <div className="section-header">
          <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={18} />
            Notification Center
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="timer-controls" style={{ marginBottom: 12 }}>
          {permissionState !== 'granted' && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void onRequestPermission()}
            >
              Enable Phone Notifications
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            style={{ flex: 1 }}
            onClick={() => void onSendTestNotification()}
          >
            Test Notification
          </button>
          {notifications.length > 0 && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onMarkAllRead}
                title="Mark all as read"
              >
                <CheckCheck size={16} />
              </button>
              <button
                type="button"
                className="btn btn-danger-outline"
                onClick={onClearAll}
                title="Clear notifications"
              >
                <Trash2 size={16} />
              </button>
            </>
          )}
        </div>

        {permissionState === 'denied' && (
          <div className="alert-banner warning" style={{ marginBottom: 12 }}>
            Phone notifications are blocked. Enable Notifications for MilkBloom in your phone
            Settings so reminders appear in the Notification Center.
          </div>
        )}

        {notifications.length === 0 ? (
          <div className="empty-state">
            <p style={{ margin: '0 0 4px', fontWeight: 700 }}>No notifications yet</p>
            <p style={{ margin: 0, fontSize: '0.84rem' }}>
              Age-based feed reminders, partner logs, and low diaper/milk powder alerts will appear
              here and in your phone&apos;s Notification Center.
            </p>
          </div>
        ) : (
          <div className="entry-list">
            {notifications.map((item) => (
              <div
                key={item.id}
                className={`entry-card ${item.read ? '' : 'unread-notif'}`}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="entry-title">{item.title}</div>
                  <div className="entry-meta">{item.body}</div>
                </div>
                <span className="entry-time">{formatTimeAgo(item.timestamp)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
