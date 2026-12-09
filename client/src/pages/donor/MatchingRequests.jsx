import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Target, CheckCircle2 } from 'lucide-react'
import api from '../../api/client'
import { PageHeader, Loader, EmptyState, RequestCard, BloodChip } from '../../components/ui'
import useAutoRefresh from '../../utils/useAutoRefresh'

export default function MatchingRequests() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('filter') === 'accepted' ? 'accepted' : 'matching'

  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api('/donors/matching').then(setData).catch((e) => setError(e.message))
  }, [])

  useEffect(() => { load() }, [load])
  useAutoRefresh(load, 20000)

  if (error) return <div className="card p-8 text-center text-red-600">{error}</div>
  if (!data) return <Loader />

  const activeList = data.requests || []
  const acceptedList = data.acceptedRequests || []
  const visible = tab === 'accepted' ? acceptedList : activeList

  return (
    <div className="animate-fade-in">
      <PageHeader
        icon={tab === 'accepted' ? <CheckCircle2 className="w-6 h-6 text-emerald-600" /> : <Target className="w-6 h-6 text-emerald-600" />}
        title={tab === 'accepted' ? `Accepted ${data.bloodGroup} Requests` : `My Matching (${data.bloodGroup}) Requests`}
        subtitle={
          tab === 'accepted'
            ? `Requests you accepted for blood group ${data.bloodGroup}, including fulfilled ones and requester phone numbers.`
            : `Active blood requests matching your ${data.bloodGroup} blood group only.`
        }
      >
        <div className="card px-4 sm:px-5 py-3 flex items-center gap-3">
          <BloodChip group={data.bloodGroup} />
          <div>
            <div className="text-2xl font-extrabold text-green-600 leading-none">
              {tab === 'accepted' ? acceptedList.length : activeList.length}
            </div>
            <div className="text-xs text-slate-500">{tab === 'accepted' ? 'Accepted' : 'Active Matching'}</div>
          </div>
        </div>
      </PageHeader>

      <div className="flex flex-wrap gap-2 mb-4">
        <button
          type="button"
          onClick={() => setSearchParams({})}
          className={`btn btn-sm ${tab === 'matching' ? 'btn-primary' : 'btn-outline'}`}
        >
          Active {data.bloodGroup} ({activeList.length})
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ filter: 'accepted' })}
          className={`btn btn-sm ${tab === 'accepted' ? 'btn-primary' : 'btn-outline'}`}
        >
          Accepted ({acceptedList.length})
        </button>
      </div>

      <div className="space-y-4">
        {visible.length ? (
          visible.map((r) => <RequestCard key={r._id} r={r} basePath="/donor/request" />)
        ) : (
          <EmptyState
            msg={
              tab === 'accepted'
                ? `You have not accepted any ${data.bloodGroup} requests yet.`
                : `No active ${data.bloodGroup} requests right now. Check back soon!`
            }
            icon={tab === 'accepted' ? <CheckCircle2 className="w-7 h-7" /> : <Target className="w-7 h-7" />}
          />
        )}
      </div>
    </div>
  )
}
