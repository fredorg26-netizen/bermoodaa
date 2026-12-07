import { Site } from "@/components/site/Site";
import { getSiteData } from "@/lib/server-db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getSiteData();
  return <Site data={data} />;
}
