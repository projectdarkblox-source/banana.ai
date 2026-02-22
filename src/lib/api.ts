import type { SessionInfo, ChatState } from '../../worker/types';
export interface ApiResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}
export const api = {
  sessions: {
    list: async (): Promise<ApiResult<SessionInfo[]>> => {
      try {
        const res = await fetch('/api/sessions');
        return await res.json();
      } catch (e) {
        return { success: false, error: 'Failed to fetch sessions' };
      }
    },
    create: async (title?: string, sessionId?: string, firstMessage?: string): Promise<ApiResult<{ sessionId: string; title: string }>> => {
      try {
        const res = await fetch('/api/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, sessionId, firstMessage })
        });
        return await res.json();
      } catch (e) {
        return { success: false, error: 'Failed to create session' };
      }
    },
    delete: async (sessionId: string): Promise<ApiResult<{ deleted: boolean }>> => {
      try {
        const res = await fetch(`/api/sessions/${sessionId}`, { method: 'DELETE' });
        return await res.json();
      } catch (e) {
        return { success: false, error: 'Failed to delete session' };
      }
    },
    get: async (sessionId: string): Promise<ApiResult<SessionInfo & { currentCode?: string }>> => {
      try {
        const res = await fetch(`/api/sessions/${sessionId}`);
        return await res.json();
      } catch (e) {
        return { success: false, error: 'Failed to get session details' };
      }
    },
    saveCode: async (sessionId: string, code: string): Promise<ApiResult<{ saved: boolean }>> => {
      try {
        const res = await fetch(`/api/sessions/${sessionId}/code`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code })
        });
        return await res.json();
      } catch (e) {
        return { success: false, error: 'Failed to save code' };
      }
    }
  }
};