// src/app/dengue/page.tsx
export const dynamic = 'force-dynamic';
import { getCombinedHealthData } from "@/lib/health";
import DengueDashboard from "@/components/DengueDashboard";

export default async function DenguePage() {
  const healthData = await getCombinedHealthData();

  // Pass only the relevant parts of the data to the component
  return (
    <DengueDashboard
      geoJsonData={healthData?.geoJsonData || null}
      summary={healthData?.dengueSummary || null}
      sourceDate={healthData?.sourceDate || null}
    />
  );
}