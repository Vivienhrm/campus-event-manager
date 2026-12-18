export interface OrganizerRequest {
  id: number
  motivation: string
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  createdAt: string
  reviewedAt: string | null
}
