import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Interface Definitions
export interface Case {
  id: number;
  case_number: string;
  title: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'UNDER REVIEW' | 'CONFIRMED' | 'DISMISSED' | 'CLOSED';
  investigator: string;
  created_at: string;
  updated_at: string;
  evidence: Evidence[];
  propagation_nodes: PropagationNode[];
}

export interface Evidence {
  id: number;
  case_id: number;
  filename: string;
  media_type: 'image' | 'video' | 'audio';
  file_path: string;
  sha256: string;
  perceptual_hash?: string;
  file_size: number;
  created_at: string;
  analyses?: Analysis[];
  provenance?: Provenance;
}

export interface Signal {
  id: number;
  analysis_id: number;
  signal_type: string;
  score: number;
  explanation: string;
}

export interface Analysis {
  id: number;
  evidence_id: number;
  overall_score: number;
  confidence: number;
  verdict: 'LIKELY_AUTHENTIC' | 'LIKELY_AI_GENERATED' | 'SUSPICIOUS' | 'INCONCLUSIVE';
  model_version: string;
  heatmap_path?: string;
  spectrogram_path?: string;
  analysis_timestamp: string;
  signals: Signal[];
}

export interface Provenance {
  id: number;
  evidence_id: number;
  c2pa_status: 'VALID' | 'MISSING' | 'INCONSISTENT' | 'UNKNOWN';
  exif_status: 'VALID' | 'MISSING' | 'INCONSISTENT' | 'UNKNOWN';
  metadata_json: {
    c2pa_details?: {
      status: string;
      issuer: string;
      timestamp: string;
      details: string;
    };
    exif_data?: Record<string, any>;
    camera_details?: string;
    software_signature?: string;
    file_history?: string;
  };
  provenance_notes?: string;
}

export interface PropagationNode {
  id: number;
  case_id: number;
  platform: string;
  url: string;
  timestamp: string;
  similarity_score: number;
  source_type: 'SOURCE' | 'RE-UPLOAD' | 'AMPLIFIER';
}

export interface AuditLog {
  id: number;
  case_id?: number;
  action: string;
  user: string;
  timestamp: string;
  details?: string;
}

export const caseService = {
  list: async () => {
    const res = await api.get<Case[]>('/cases');
    return res.data;
  },
  get: async (id: number) => {
    const res = await api.get<Case>(`/cases/${id}`);
    return res.data;
  },
  create: async (data: { title: string; description?: string; priority?: string; investigator: string }) => {
    const res = await api.post<Case>('/cases', data);
    return res.data;
  },
  update: async (id: number, data: Partial<Case>) => {
    const res = await api.patch<Case>(`/cases/${id}`, data);
    return res.data;
  }
};

export const mediaService = {
  upload: async (caseId: number, file: File, onProgress?: (percentage: number) => void) => {
    const formData = new FormData();
    formData.append('case_id', caseId.toString());
    formData.append('file', file);
    
    const res = await api.post<Evidence>('/media/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percentCompleted);
        }
      }
    });
    return res.data;
  },
  get: async (id: number) => {
    const res = await api.get<Evidence>(`/media/${id}`);
    return res.data;
  },
  getDownloadUrl: (id: number) => `/api/media/${id}/download`,
};

export const analysisService = {
  trigger: async (mediaId: number) => {
    const res = await api.post<Analysis>(`/analyze/${mediaId}`);
    return res.data;
  },
  getLatest: async (mediaId: number) => {
    const res = await api.get<Analysis>(`/analyze/${mediaId}/result`);
    return res.data;
  }
};

export const provenanceService = {
  get: async (mediaId: number) => {
    const res = await api.get<Provenance>(`/provenance/${mediaId}`);
    return res.data;
  }
};

export const similarityService = {
  search: async (caseId: number, perceptualHash: string) => {
    const res = await api.post<{ matched: boolean; similarity_score: number; nodes: PropagationNode[] }>(
      '/similarity/search',
      { case_id: caseId, perceptual_hash: perceptualHash }
    );
    return res.data;
  }
};

export const propagationService = {
  list: async (caseId: number) => {
    const res = await api.get<PropagationNode[]>(`/propagation/${caseId}`);
    return res.data;
  },
  add: async (data: { case_id: number; platform: string; url: string; similarity_score?: number; source_type?: string }) => {
    const res = await api.post<PropagationNode>('/propagation/node', data);
    return res.data;
  }
};

export const reportService = {
  trigger: async (caseId: number) => {
    const res = await api.post<{ message: string; filename: string }>(`/reports/${caseId}`);
    return res.data;
  },
  getDownloadUrl: (caseId: number) => `/api/reports/${caseId}/download`,
};

export const auditService = {
  list: async (caseId: number) => {
    const res = await api.get<AuditLog[]>(`/audit/${caseId}`);
    return res.data;
  }
};

export const demoService = {
  seed: async () => {
    const res = await api.post<{ status: string; message: string; case_id: number }>('/demo/seed');
    return res.data;
  }
};

export const authService = {
  login: async (credentials: any) => {
    const res = await api.post('/auth/login', credentials);
    return res.data;
  },
  register: async (userData: any) => {
    const res = await api.post('/auth/register', userData);
    return res.data;
  },
  me: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  }
};
