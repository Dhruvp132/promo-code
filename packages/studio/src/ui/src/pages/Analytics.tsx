// packages/studio/src/ui/src/pages/Analytics.tsx
import React, { useEffect, useState } from 'react'

interface Stat { id: string; code: string; rewardType: string; isActive: boolean; globalUsageLimit: number; redemptionCount: number }

export default function Analytics() {
  const [stats, setStats] = useState<Stat[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/analytics')
      .then(r => r.json())
      .then(data => { setStats(data.data); setLoading(false) })
  }, [])

  if (loading) return <p>Loading analytics...</p>

  return (
    <div>
      <h2>Analytics</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #eee' }}>
            <th style={{ textAlign: 'left', padding: 8 }}>Code</th>
            <th style={{ textAlign: 'left', padding: 8 }}>Type</th>
            <th style={{ textAlign: 'left', padding: 8 }}>Redemptions</th>
            <th style={{ textAlign: 'left', padding: 8 }}>Limit</th>
            <th style={{ textAlign: 'left', padding: 8 }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {stats.map(s => (
            <tr key={s.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
              <td style={{ padding: 8 }}><strong>{s.code}</strong></td>
              <td style={{ padding: 8 }}>{s.rewardType}</td>
              <td style={{ padding: 8 }}>{s.redemptionCount}</td>
              <td style={{ padding: 8 }}>{s.globalUsageLimit === 0 ? 'Unlimited' : s.globalUsageLimit}</td>
              <td style={{ padding: 8 }}>
                <span style={{ color: s.isActive ? 'green' : 'red' }}>
                  {s.isActive ? 'Active' : 'Inactive'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
