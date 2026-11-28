
export * from '../lib/qrTypes';

import type {
  QRType,
  QRContent,
  QRDesign,
} from '../lib/qrTypes';

export interface QRCode {
  id: string;
  user_id: string;
  name: string;
  type: QRType | string;
  destination: string;
  data: Record<string, any>;
  is_dynamic: boolean;
  foreground_color: string;
  background_color: string;
  error_correction: 'L' | 'M' | 'Q' | 'H';
  size: number;
  logo_url: string | null;
  tags: string[];
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  scans?: number;
  [key: string]: any;
}

export interface QRLink {
  id: string;
  qr_id: string;
  title?: string;
  label?: string;
  url: string;
  description?: string;
  position?: number;
  created_at?: string;
  [key: string]: any;
}

export interface BusinessCard {
  id: string;
  user_id: string;
  name: string;
  first_name?: string;
  last_name?: string;
  company?: string;
  title?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  logo_url?: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface UserProfile {
  id: string;
  email?: string;
  full_name?: string;
  avatar_url?: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface QRCodeRecord {
  id: string;
  name: string;
  type: QRType;
  content: QRContent;
  design?: QRDesign;
}
