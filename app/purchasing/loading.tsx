export default function PurchasingLoading() {
  return (
    <div className="min-h-0 w-full bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto w-full max-w-7xl animate-pulse">
        <div className="h-8 w-48 rounded-lg bg-slate-200" />
        <div className="mt-2 h-4 w-72 rounded bg-slate-200" />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-28 rounded-xl border border-slate-200 bg-white" />)}
        </div>
        <div className="mt-6 h-96 rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}
