import SensorCards from '../components/SensorCards';
import GpsMap from '../components/GpsMap';
import SensorCharts from '../components/SensorCharts';
import RecentReadingsCard from '../components/RecentReadingsCard';

export default function DashboardPage({ latest, mapRecords }) {
  return (
    <div className="space-y-6">
      <SensorCards latest={latest} />

      <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <GpsMap
            records={mapRecords}
            latest={latest}
            heightClass="h-[320px] sm:h-[380px] lg:h-[420px]"
          />
        </div>
        <div className="xl:col-span-5">
          <SensorCharts records={mapRecords} />
        </div>
      </div>

      <RecentReadingsCard records={mapRecords} />
    </div>
  );
}
