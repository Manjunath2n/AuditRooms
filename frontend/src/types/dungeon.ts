/**
 * Type definitions matching backend/scanner.py JSON response schema
 */

export interface CodeFix {
  title: string;
  description: string;
  code: string;
  file: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
}

export interface ErrorDetail {
  severity: 'critical' | 'high' | 'medium' | 'low';
  message: string;
  element: string;
  context: string;
  code_fix: CodeFix;
}

export interface Monster {
  name: string;
  appearance: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
}

export interface Room {
  name: string;
  description: string;
  pass_status: 'passed' | 'failed';
  severity_score: number;
  monster_count: number;
  monsters: Monster[];
  errors: ErrorDetail[];
  keys_collected: string[];
}

export interface OverallStatistics {
  total_errors: number;
  total_warnings: number;
  critical_issues: number;
  scan_duration_ms: number;
  rooms_passed: number;
  rooms_failed: number;
}

export interface DungeonBlueprint {
  audit_url: string;
  timestamp: string;
  rooms: Room[];
  overall_statistics: OverallStatistics;
}

export interface AuditRequest {
  url: string;
  preset?: string;
}

export interface AuditResponse {
  dungeon_blueprint: DungeonBlueprint;
  status?: string;
  error?: string;
}
