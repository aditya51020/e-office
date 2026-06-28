/// <reference types="vite/client" />
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

export interface User {
  id: string;
  name: string;
  email: string;
  status?: 'PENDING' | 'ACTIVE' | 'REJECTED';
  role?: {
    name: string;
    permissions: Array<{ permission: { name: string } }>;
  };
}

export type FileType = 'GENERAL' | 'CONFIDENTIAL' | 'POLICY' | 'PERSONNEL' | 'FINANCIAL';
export type FileNature = 'RUNNING' | 'DISPOSAL';
export type FileStatus = 'CREATED' | 'UNDER_REVIEW' | 'FORWARDED' | 'SIGNED' | 'CLOSED' | 'REJECTED' | 'HELD';
// FolderStatus is now synced with FileStatus for unified workflow tracking
export type FolderStatus = FileStatus;
export type DocumentType = 
  | 'NOTE_SHEET' 
  | 'CORRESPONDENCE' 
  | 'DRAFT' 
  | 'ANNEXURE' 
  | 'ORDER' 
  | 'VERDICT' 
  | 'MINUTES';

export interface Document {
  id: string;
  fileId: string;
  folderId?: string;
  documentType: DocumentType;
  filename: string;
  filepath: string;
  mimetype: string;
  size: number;
  uploadDate: string;
  versionNumber: number;
  totalPages?: number;
  description?: string;
  file?: FileRecord;
  folder?: RegistryFolder;
}

export interface FolderMovement {
  id: string;
  folderId: string;
  fromSection: string;
  toSection: string;
  movementDate: string;
  receivedById: string;
  receivedBy: User;
  remarks?: string;
}

export interface RegistryFolder {
  id: string;
  folderNumber: string;
  fileId: string;
  file?: FileRecord;
  creationDate: string;
  currentLocation: string;
  currentOwnerId?: string;
  currentOwner?: User;
  status: FolderStatus;
  caseId?: string;
  court?: string;
  establishment?: string;
  movements?: FolderMovement[];
  documents?: Document[];
  _count?: {
    movements: number;
    documents: number;
  };
}

export interface FileRecord {
  id: string;
  fileType: FileType;
  nature: FileNature;
  fileNumber: string;
  fileYear: number;
  department: string;
  category?: string;
  subject: string;
  description?: string;
  filingDate: string;
  status: FileStatus;
  currentOwnerId?: string;
  currentOwner?: User;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  creator?: User;
  signedBy?: string;
  signer?: User;
  signedAt?: string;
  signatureHash?: string;
  isDeleted?: boolean;
  folders?: RegistryFolder[];
  documents?: Document[];
  remarks?: Remark[];
  _count?: {
    documents: number;
    folders: number;
  };
  isBookmarked?: boolean;
}

export interface DocumentBookmark {
  id: string;
  documentId: string;
  type: string;
  startPage: number;
  endPage: number;
  createdAt: string;
}

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('e-office-token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      sessionStorage.removeItem('e-office-token');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login?error=unauthorized';
      }
    }
    return Promise.reject(error);
  }
);

export const fileService = {
  getFiles: (params: any) => api.get('/files', { params }).then(res => res.data),
  getFileById: (id: string) => api.get<FileRecord>(`/files/${id}`).then(res => res.data),
  /**
   * Creates a file record, optionally with document attachments.
   * Always sends as multipart/form-data.
   */
  createFile: (data: {
    fileNumber: string;
    fileYear: number;
    fileType?: string;
    nature?: string;
    department: string;
    category?: string;
    subject: string;
    description?: string;
    documentType?: string;
    attachmentDescription?: string;
    documents?: File[];
  }) => {
    const formData = new FormData();
    formData.append('fileNumber', data.fileNumber);
    formData.append('fileYear', String(data.fileYear));
    formData.append('fileType', data.fileType || 'GENERAL');
    formData.append('nature', data.nature || 'RUNNING');
    formData.append('department', data.department);
    formData.append('subject', data.subject);
    if (data.category) formData.append('category', data.category);
    if (data.description) formData.append('description', data.description);
    if (data.documentType) formData.append('documentType', data.documentType);
    if (data.attachmentDescription) formData.append('attachmentDescription', data.attachmentDescription);

    // Append each file under the field name "documents"
    if (data.documents && data.documents.length > 0) {
      data.documents.forEach((file) => {
        formData.append('documents', file);
      });
    }

    return api.post('/files', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(res => res.data);
  },
  uploadDocuments: (id: string, documents: File[]) => {
    const formData = new FormData();
    documents.forEach((file) => formData.append('documents', file));
    return api.post(`/files/${id}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(res => res.data);
  },
  updateFile: (id: string, data: any) => api.put(`/files/${id}`, data).then(res => res.data),
  forwardFile: (id: string, targetOwnerId: string) => api.post(`/files/${id}/forward`, { targetOwnerId }).then(res => res.data),
  addRemark: (id: string, content: string) => api.post(`/files/${id}/remark`, { content }).then(res => res.data),
  deleteFile: (id: string) => api.delete(`/files/${id}`).then(res => res.data),
  approveFile: (id: string) => api.post(`/files/${id}/approve`).then(res => res.data),
  rejectFile: (id: string) => api.post(`/files/${id}/reject`).then(res => res.data),
  holdFile: (id: string) => api.post(`/files/${id}/hold`).then(res => res.data),
};

export const registryService = {
  getFolders: (fileId?: string) => api.get('/registry', { params: { fileId } }).then(res => res.data),
  createFolder: (data: { 
    fileId: string; 
    currentLocation: string;
    caseId?: string;
    court?: string;
    establishment?: string;
  }) => 
    api.post('/registry', data).then(res => res.data),
  moveFolder: (id: string, data: { fromSection: string; toSection: string; receivedById: string; remarks?: string }) =>
    api.post(`/registry/${id}/move`, data).then(res => res.data),
  getHistory: (id: string) => api.get<FolderMovement[]>(`/registry/${id}/history`).then(res => res.data),
};

export const documentService = {
  getDocuments: (fileId?: string) => api.get('/documents', { params: { fileId } }).then(res => res.data),
  uploadDocument: (data: FormData) => 
    api.post('/documents/upload', data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(res => res.data),
  getDocumentById: (id: string) => api.get<Document>(`/documents/${id}`).then(res => res.data),
};

export interface AuditLog {
  id: string;
  userId?: string;
  user?: User;
  action: string;
  entityType: string;
  entityId?: string;
  details?: any;
  createdAt: string;
}

export interface Role {
  id: string;
  name: string;
}

export const authService = {
  register: (data: { name: string; email: string; pass: string }) => 
    api.post('/auth/register', data).then(res => res.data),
};

export const adminService = {
  getPendingUsers: () => api.get<User[]>('/admin/users/pending').then(res => res.data),
  approveUser: (id: string, roleId: string) => 
    api.patch(`/admin/users/${id}/approve`, { roleId }).then(res => res.data),
  rejectUser: (id: string) => 
    api.patch(`/admin/users/${id}/reject`).then(res => res.data),
  getAuditLogs: (params?: any) => 
    api.get<AuditLog[]>('/admin/audit-logs', { params }).then(res => res.data),
  getFileAuditLogs: (id: string) =>
    api.get<AuditLog[]>(`/audit/file/${id}`).then(res => res.data),
  getAllUsers: () => api.get<User[]>('/admin/users').then(res => res.data),
  updateUserRole: (id: string, roleId: string) => 
    api.patch(`/admin/users/${id}/role`, { roleId }).then(res => res.data),
  getRoles: () => api.get<Role[]>('/rbac/roles').then(res => res.data),
};

export const dashboardService = {
  getSummary: () => api.get('/dashboard/summary').then(res => res.data),
  getDistribution: () => api.get('/dashboard/distribution').then(res => res.data),
  getBottlenecks: () => api.get('/dashboard/bottlenecks').then(res => res.data),
  getActivity: () => api.get('/dashboard/activity').then(res => res.data),
  getPersonalized: () => api.get('/dashboard/personalized').then(res => res.data),
  search: (q: string) => api.get('/dashboard/search', { params: { q } }).then(res => res.data),
};

export const notificationService = {
  getNotifications: () => api.get('/notifications').then(res => res.data),
  getUnreadCount: () => api.get('/notifications/unread-count').then(res => res.data),
  markAsRead: (id: string) => api.patch(`/notifications/${id}/read`).then(res => res.data),
  markAllAsRead: () => api.patch('/notifications/read-all').then(res => res.data),
};

export const userService = {
  getMe: () => api.get<User>('/users/me').then(res => res.data),
  getUsers: () => api.get<User[]>('/users').then(res => res.data),
  getPermissions: (userId: string) => api.get<string[]>(`/rbac/users/${userId}/permissions`).then(res => res.data),
};

export interface Remark {
  id: string;
  fileId: string;
  userId: string;
  user?: User;
  content: string;
  createdAt: string;
}

export interface Signature {
  id: string;
  documentId: string;
  signedById: string;
  signatureType: 'DSC' | 'ESIGN';
  signatureHash: string;
  originalHash: string;
  certificateInfo: any;
  signedAt: string;
  verificationStatus: string;
}

export interface DraftVersion {
  id: string;
  draftId: string;
  content: string;
  versionNumber: number;
  createdAt: string;
}

export interface Draft {
  id: string;
  fileId: string;
  createdBy: string;
  title: string;
  content: string;
  version: number;
  isFinal: boolean;
  createdAt: string;
  updatedAt: string;
  creator?: { id: string; name: string; email: string };
  versions?: DraftVersion[];
  _count?: { versions: number };
}

export const draftService = {
  getDraftsByFile: (fileId: string): Promise<Draft[]> => api.get(`/drafts/file/${fileId}`).then(res => res.data),
  getDraftById: (id: string): Promise<Draft> => api.get(`/drafts/${id}`).then(res => res.data),
  createDraft: (data: { fileId: string; title: string; content: string }): Promise<Draft> => api.post('/drafts', data).then(res => res.data),
  updateDraft: (id: string, content: string): Promise<Draft> => api.patch(`/drafts/${id}`, { content }).then(res => res.data),
  finalizeDraft: (id: string): Promise<Draft> => api.post(`/drafts/${id}/finalize`).then(res => res.data),
};

export const signatureService = {
  initiateSign: (documentId: string) => api.post('/signature/initiate', { documentId }).then(res => res.data),
  completeSign: (data: { documentId: string; signedHash: string; certificateInfo: any; signatureType: string }) => 
    api.post('/signature/complete', data).then(res => res.data),
  verifySignature: (documentId: string) => api.get(`/signature/verify/${documentId}`).then(res => res.data),
};

export const bookmarkService = {
  add: (fileId: string) => api.post('/bookmarks', { fileId }).then(res => res.data),
  remove: (fileId: string) => api.delete(`/bookmarks/${fileId}`).then(res => res.data),
  list: (): Promise<FileRecord[]> => api.get('/bookmarks').then(res => res.data),
};

export const casesService = {
  search: (caseNo: string, year?: number) => 
    api.get('/cases/search', { params: { caseNo, year } }).then(res => res.data),
  getTypes: (q?: string) => 
    api.get('/cases/types', { params: { q } }).then(res => res.data),
};

export const documentBookmarkService = {
  create: (documentId: string, data: { type: string; startPage: number; endPage: number }) => 
    api.post<DocumentBookmark>(`/documents/${documentId}/bookmarks`, data).then(res => res.data),
  getBookmarks: (documentId: string) => 
    api.get<DocumentBookmark[]>(`/documents/${documentId}/bookmarks`).then(res => res.data),
  delete: (id: string) => 
    api.delete(`/documents/bookmarks/${id}`).then(res => res.data),
};

export default api;
