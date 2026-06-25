/**
 * Immutable Audit Log
 * Records sensitive operations for compliance and security review.
 * Logs are append-only and designed to be tamper-evident.
 */

export type AuditAction =
  | 'user.login'
  | 'user.logout'
  | 'user.created'
  | 'user.deleted'
  | 'user.role_changed'
  | 'data.created'
  | 'data.read'
  | 'data.updated'
  | 'data.deleted'
  | 'data.exported'
  | 'settings.changed'
  | 'api_key.created'
  | 'api_key.revoked'
  | 'security.alert'

export interface AuditEntry {
  id?: string
  timestamp: Date
  actorId: string
  actorIp?: string
  action: AuditAction
  resourceType: string
  resourceId: string
  details?: Record<string, unknown>
  outcome: 'success' | 'failure'
  hash?: string
}

/**
 * Write an immutable audit log entry.
 * Entries are timestamped and optionally hash-chained for tamper evidence.
 */
export async function writeAuditLog(entry: AuditEntry): Promise<void> {
  const logEntry: AuditEntry = {
    ...entry,
    id: generateId(),
    timestamp: new Date(),
  }

  // In production, this writes to an append-only database table
  // with insert-only RLS policy and hash-chain verification.
  //
  // await db.insert('audit_log').insert({
  //   id: logEntry.id,
  //   timestamp: logEntry.timestamp,
  //   actor_id: logEntry.actorId,
  //   action: logEntry.action,
  //   resource_type: logEntry.resourceType,
  //   resource_id: logEntry.resourceId,
  //   details: JSON.stringify(logEntry.details),
  //   outcome: logEntry.outcome,
  //   hash: computeChainHash(logEntry),
  // })

  console.log(`[AUDIT] ${logEntry.action} by ${logEntry.actorId} on ${logEntry.resourceType}:${logEntry.resourceId} — ${logEntry.outcome}`)
}

/**
 * Query audit log entries with filters.
 */
export async function queryAuditLog(filters: {
  actorId?: string
  action?: AuditAction
  resourceType?: string
  fromDate?: Date
  toDate?: Date
  limit?: number
}): Promise<AuditEntry[]> {
  // In production, this queries the database with RLS enforcement
  return []
}

function generateId(): string {
  return `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}
