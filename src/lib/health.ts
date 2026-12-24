// src/lib/health.ts
// Fetches and summarises dengue + PSI data from data.gov.sg.
// Used directly by the server-rendered pages and by /api/health-data.
import axios from "axios";
import { unstable_cache } from "next/cache";
import type { CombinedHealthData } from "@/types";

// 1. Types for Dengue Data (shared with the client components via @/types)
type DengueGeoJson = CombinedHealthData["geoJsonData"];
type DengueFeature = DengueGeoJson["features"][number];

interface DengueSummary {
  totalClusters: number;
  totalCases: number;
  topCluster: { locality: string; cases: number };
}

// 2. Types for PSI Data
interface PsiReadings {
  national: number;
  north: number;
  south: number;
  east: number;
  west: number;
  central: number;
}
interface RegionMetadata {
  name: string;
  labelLocation: { latitude: number; longitude: number };
}
interface PsiApiResponse {
  data: {
    items: { readings: { psi_twenty_four_hourly: PsiReadings } }[];
    regionMetadata: RegionMetadata[];
  };
}
interface PsiSummary {
  nationwideAverage: number;
  regions: PsiReadings;
  regionMetadata: RegionMetadata[];
}

// data.gov.sg normally sends CASE_SIZE as a number; coerce defensively.
const caseSize = (feature: DengueFeature) =>
  Number(feature.properties.CASE_SIZE) || 0;

const processDengueData = (geoJsonData: DengueGeoJson): DengueSummary => {
  if (!geoJsonData?.features?.length) {
    return {
      totalClusters: 0,
      totalCases: 0,
      topCluster: { locality: "N/A", cases: 0 },
    };
  }

  const features = geoJsonData.features;
  const totalCases = features.reduce((sum, f) => sum + caseSize(f), 0);
  const top = features.reduce((max, f) => (caseSize(f) > caseSize(max) ? f : max));

  return {
    totalClusters: features.length,
    totalCases,
    topCluster: { locality: top.properties.LOCALITY, cases: caseSize(top) },
  };
};

const processPsiData = (psiApiResponse: PsiApiResponse): PsiSummary => {
  const psiData = psiApiResponse?.data;
  const defaultRegions = {
    national: 0,
    north: 0,
    south: 0,
    east: 0,
    west: 0,
    central: 0,
  };

  const readings = psiData?.items?.[0]?.readings?.psi_twenty_four_hourly;
  if (!readings) {
    return { nationwideAverage: 0, regions: defaultRegions, regionMetadata: [] };
  }

  const regionalValues = Object.values(readings).filter(
    (value): value is number => typeof value === "number",
  );
  const nationwideAverage =
    readings.national ||
    (regionalValues.length > 0
      ? Math.round(
          regionalValues.reduce((sum, val) => sum + val, 0) /
            regionalValues.length,
        )
      : 0);

  return {
    nationwideAverage,
    regions: { ...defaultRegions, ...readings },
    regionMetadata: psiData.regionMetadata || [],
  };
};

async function fetchFromDataGovSg(): Promise<CombinedHealthData> {
  const dengueDatasetId = "d_dbfabf16158d1b0e1c420627c0819168";
  const denguePollUrl = `https://api-open.data.gov.sg/v1/public/api/datasets/${dengueDatasetId}/poll-download`;
  const psiUrl = "https://api-open.data.gov.sg/v2/real-time/api/psi";

  const [denguePollResponse, psiResponse] = await Promise.all([
    axios.get(denguePollUrl),
    axios.get<PsiApiResponse>(psiUrl),
  ]);

  if (denguePollResponse.data.code !== 0)
    throw new Error(`Dengue API error: ${denguePollResponse.data.errorMsg}`);
  // Pre-signed S3 link, valid for an hour: longer than the cache window below.
  const dengueDownloadUrl = denguePollResponse.data.data.url;
  const geoJsonResponse = await axios.get<DengueGeoJson>(dengueDownloadUrl);

  return {
    dengueSummary: processDengueData(geoJsonResponse.data),
    psiSummary: processPsiData(psiResponse.data),
    geoJsonData: geoJsonResponse.data,
    sourceDate: new Date().toISOString().split("T")[0],
  };
}

/**
 * Throws on upstream failure. Successful results go in Next's data cache for
 * 30 minutes, which (unlike a module variable) is shared by every serverless
 * instance on Vercel and survives cold starts. That keeps us well under
 * data.gov.sg's rate limit, which allows only a few requests at a time.
 * Failures are not cached, so the next visitor retries.
 */
export const fetchHealthData = unstable_cache(
  fetchFromDataGovSg,
  ["health-data-v1"],
  { revalidate: 1800 },
);

/** For pages: returns null instead of throwing so the UI can degrade gracefully. */
export async function getCombinedHealthData(): Promise<CombinedHealthData | null> {
  try {
    return await fetchHealthData();
  } catch (error) {
    console.error("Error in getCombinedHealthData:", error);
    return null;
  }
}
