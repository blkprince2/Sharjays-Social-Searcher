
export enum MatchType {
  STRONG = 'STRONG',
  SIMILAR = 'SIMILAR'
}

export enum PlatformStatus {
  CHECKED = 'CHECKED',
  NOT_SUPPORTED = 'NOT_SUPPORTED',
  RATE_LIMITED = 'RATE_LIMITED',
  ERROR = 'ERROR'
}

export interface SocialResult {
  id: string;
  platform: string;
  username: string;
  url: string;
  matchType: MatchType;
  confidence: number;
  reason: string;
  icon: string;
  imageUrl?: string;
}

export interface PlatformCheck {
  name: string;
  status: PlatformStatus;
  details?: string;
}

export interface AuditEntry {
  timestamp: string;
  action: string;
  details: string;
}
