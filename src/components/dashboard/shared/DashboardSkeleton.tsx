/**
 * Skeleton pentru dashboard, afișat instant de loading.tsx cât timp componenta
 * server (cu query-urile spre Neon) se rezolvă. Nu face baza mai rapidă — dar
 * utilizatorul vede structura imediat, nu o pagină albă. Câștig de percepție.
 *
 * Formele oglindesc overview-ul real: rând de 4 KPI + conținut pe două coloane.
 * Gri neutru intenționat — un skeleton colorat distrage.
 */
function Bar({ w, h = 12 }: { w: string; h?: number }) {
  return (
    <div
      className="rounded bg-[#E8EBF0]"
      style={{ width: w, height: h }}
    />
  );
}

function KpiCard() {
  return (
    <div className="rounded-[10px] border border-[#E8EBF0] bg-white px-4 py-4 md:px-5 md:py-[18px]">
      <Bar w="40%" h={10} />
      <div className="mt-3">
        <Bar w="60%" h={24} />
      </div>
      <div className="mt-3">
        <Bar w="50%" h={10} />
      </div>
    </div>
  );
}

function BlockCard({ lines = 4 }: { lines?: number }) {
  return (
    <div className="rounded-[10px] border border-[#E8EBF0] bg-white p-5">
      <Bar w="35%" h={14} />
      <div className="mt-5 space-y-3">
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-9 w-9 shrink-0 rounded-full bg-[#F1F3F5]" />
            <div className="flex-1 space-y-2">
              <Bar w={`${70 - i * 8}%`} h={11} />
              <Bar w={`${45 - i * 5}%`} h={9} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardSkeleton() {
  return (
    <div className="animate-pulse p-6">
      {/* titlu */}
      <div className="mb-6 space-y-3">
        <Bar w="220px" h={22} />
        <Bar w="320px" h={12} />
      </div>

      {/* rând KPI */}
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <KpiCard />
        <KpiCard />
        <KpiCard />
        <KpiCard />
      </div>

      {/* conținut pe două coloane (1fr + 340px), ca în overview */}
      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1fr_340px]">
        <BlockCard lines={4} />
        <BlockCard lines={3} />
      </div>
    </div>
  );
}
