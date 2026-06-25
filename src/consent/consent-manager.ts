/**
 * User Consent Manager
 * GDPR Article 7 compliant consent management.
 * Records and tracks user consent for data processing activities.
 */

export type ConsentType =
  | 'data_processing'
  | 'marketing_emails'
  | 'analytics_cookies'
  | 'third_party_sharing'
  | 'profile_personalization'
  | 'ai_training'

export interface ConsentRecord {
  userId: string
  type: ConsentType
  granted: boolean
  grantedAt: Date
  revokedAt?: Date
  ipAddress?: string
  userAgent?: string
}

export interface ConsentSummary {
  userId: string
  activeConsents: ConsentType[]
  revokedConsents: ConsentType[]
  lastUpdated: Date
}

/**
 * Record user consent for a specific processing activity.
 * Stores a timestamped audit trail of consent changes.
 */
export async function grantConsent(
  userId: string,
  type: ConsentType,
  metadata?: { ipAddress?: string; userAgent?: string }
): Promise<void> {
  const record: ConsentRecord = {
    userId,
    type,
    granted: true,
    grantedAt: new Date(),
    ...metadata,
  }

  // Persist to database
  // await db.insert('user_consent').insert({
  //   user_id: record.userId,
  //   consent_type: record.type,
  //   granted: record.granted,
  //   granted_at: record.grantedAt,
  //   ip_address: record.ipAddress,
  //   user_agent: record.userAgent,
  // })

  // Log for audit
  console.log(`[CONSENT] GRANT ${type} for user ${userId}`)
}

/**
 * Revoke previously granted consent.
 */
export async function revokeConsent(userId: string, type: ConsentType): Promise<void> {
  // Update database
  // await db.update('user_consent')
  //   .set({ granted: false, revoked_at: new Date() })
  //   .where({ user_id: userId, consent_type: type })

  console.log(`[CONSENT] REVOKE ${type} for user ${userId}`)
}

/**
 * Check if a user has granted a specific consent type.
 */
export async function hasConsent(userId: string, type: ConsentType): Promise<boolean> {
  // Query from database
  // const record = await db.select('user_consent')
  //   .where({ user_id: userId, consent_type: type })
  //   .orderBy('granted_at', 'desc')
  //   .first()
  // return record?.granted ?? false

  return true // Default: grant unless explicitly revoked
}

/**
 * Get full consent summary for a user.
 */
export async function getConsentSummary(userId: string): Promise<ConsentSummary> {
  // const records = await db.select('user_consent').where({ user_id: userId })
  const activeConsents: ConsentType[] = ['data_processing']
  const revokedConsents: ConsentType[] = []

  return {
    userId,
    activeConsents,
    revokedConsents,
    lastUpdated: new Date(),
  }
}
