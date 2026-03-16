import React, { createContext, useContext, useState, useEffect } from 'react';
import { companyService } from '../services/companyService';

interface Workspace {
  id: number;
  name: string;
  description?: string;
  // Optional ownership/creator fields returned from the API
  userId?: number; // older/alternate name
  ownerId?: number;
  createdBy?: number;
}

interface WorkspaceContextType {
  currentWorkspace: Workspace | null;
  workspaces: Workspace[];
  switchWorkspace: (workspaceId: number) => void;
  createWorkspace: (data: { name: string; description?: string }) => Promise<void>;
  updateWorkspace: (id: number, data: { name: string; description?: string }) => Promise<void>;
  deleteWorkspace: (id: number) => Promise<void>;
  loadWorkspaces: () => Promise<void>;
  leaveWorkspace: (workspaceId: number) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);

  const loadWorkspaces = async () => {
    try {
      const savedUser = localStorage.getItem('user');
      if (!savedUser) return;
      
      const user = JSON.parse(savedUser);
      const data = await companyService.getCompanies(user.id);
      setWorkspaces(data);
      
      const savedId = localStorage.getItem('currentWorkspaceId');
      if (savedId && data.find((w: Workspace) => w.id === parseInt(savedId))) {
        setCurrentWorkspace(data.find((w: Workspace) => w.id === parseInt(savedId)));
      } else if (data.length > 0) {
        setCurrentWorkspace(data[0]);
        localStorage.setItem('currentWorkspaceId', data[0].id.toString());
      }
    } catch (error: any) {
      if (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || !error.response) {
        setWorkspaces([]);
        setCurrentWorkspace(null);
        localStorage.removeItem('currentWorkspaceId');
      } else {
        console.error('Failed to load workspaces:', error);
      }
    }
  };

  const switchWorkspace = (workspaceId: number) => {
    const workspace = workspaces.find(w => w.id === workspaceId);
    if (workspace) {
      setCurrentWorkspace(workspace);
      localStorage.setItem('currentWorkspaceId', workspaceId.toString());
    }
  };

  const createWorkspace = async (data: { name: string; description?: string }) => {
    const savedUser = localStorage.getItem('user');
    if (!savedUser) throw new Error('User not authenticated');
    
    const user = JSON.parse(savedUser);
    const newWorkspace = await companyService.createCompany({ ...data, userId: user.id });
    await loadWorkspaces();
    switchWorkspace(newWorkspace.id);
  };

  const updateWorkspace = async (id: number, data: { name: string; description?: string }) => {
    const savedUser = localStorage.getItem('user');
    if (!savedUser) throw new Error('User not authenticated');
    
    const user = JSON.parse(savedUser);
    await companyService.updateCompany(id, { ...data, userId: user.id });
    await loadWorkspaces();
  };

  const deleteWorkspace = async (id: number) => {
    const savedUser = localStorage.getItem('user');
    if (!savedUser) throw new Error('User not authenticated');
    
    const user = JSON.parse(savedUser);
    await companyService.deleteCompany(id, user.id);
    await loadWorkspaces();
    if (currentWorkspace?.id === id) {
      if (workspaces.length > 1) {
        const nextWorkspace = workspaces.find(w => w.id !== id);
        if (nextWorkspace) switchWorkspace(nextWorkspace.id);
      } else {
        setCurrentWorkspace(null);
        localStorage.removeItem('currentWorkspaceId');
      }
    }
  };

  const leaveWorkspace = async (workspaceId: number) => {
    const savedUser = localStorage.getItem('user');
    if (!savedUser) throw new Error('User not authenticated');
    const user = JSON.parse(savedUser);
    try {
      // remove user from the company/workspace. Backend should cascade-removals (groups, projects, tasks) as needed.
      await companyService.removeUser(workspaceId, user.id);
      await loadWorkspaces();

      // If leaving current workspace, switch to another or clear
      if (currentWorkspace?.id === workspaceId) {
        const remaining = workspaces.filter(w => w.id !== workspaceId);
        if (remaining.length > 0) {
          switchWorkspace(remaining[0].id);
        } else {
          setCurrentWorkspace(null);
          localStorage.removeItem('currentWorkspaceId');
        }
      }
    } catch (error) {
      console.error('Failed to leave workspace:', error);
      throw error;
    }
  };

  useEffect(() => {
    loadWorkspaces();
    const interval = setInterval(() => {
      loadWorkspaces();
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <WorkspaceContext.Provider value={{ currentWorkspace, workspaces, switchWorkspace, createWorkspace, updateWorkspace, deleteWorkspace, loadWorkspaces, leaveWorkspace }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within WorkspaceProvider');
  }
  return context;
}
