import { LoaderCircle } from 'lucide-react'

export function LoadingSpinner({ label }: { label: string }) {
  return <div role="status" className="flex justify-center py-3">
    <LoaderCircle aria-hidden="true" size={22} className="text-indigo-600 motion-safe:animate-spin"/>
    <span className="sr-only">{label}</span>
  </div>
}
