'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Workspace } from '@/types';
import { newId } from '@/lib/id';

interface WorkspaceState {
  activeWorkspaceId: string | null;
  workspaces: Workspace[];
  setActive: (id: string) => void;
  addWorkspace: (data: Partial<Workspace>) => Workspace;
  updateWorkspace: (id: string, patch: Partial<Workspace>) => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      activeWorkspaceId: null,
      workspaces: [],
      setActive: (id) => set({ activeWorkspaceId: id }),
      addWorkspace: (data) => {
        const ws: Workspace = {
          id: newId('ws_'),
          name: data.name ?? 'Yangi workspace',
          businessName: data.businessName ?? 'Yangi biznes',
          businessType: data.businessType ?? 'Retail',
          baseCurrency: data.baseCurrency ?? 'UZS',
          timezone: data.timezone ?? 'Asia/Tashkent',
          defaultCostingMethod: data.defaultCostingMethod ?? 'FIFO',
          quantityPrecision: data.quantityPrecision ?? 3,
          allowNegativeStock: data.allowNegativeStock ?? false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          archived: false,
        };
        set((s) => ({
          workspaces: [...s.workspaces, ws],
          activeWorkspaceId: ws.id,
        }));
        return ws;
      },
      updateWorkspace: (id, patch) =>
        set((s) => ({
          workspaces: s.workspaces.map((w) =>
            w.id === id
              ? { ...w, ...patch, updatedAt: new Date().toISOString() }
              : w
          ),
        })),
    }),
    {
      name: 'omborpro:workspaces',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
