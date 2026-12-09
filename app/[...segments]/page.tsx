/* Mount the race application for localized and nested page URLs. */
import RaceApp from "../race-app";
/** Pass the requested locale and path segments to the race application. */
export default async function Page({
  params,
}: {
  params: Promise<{ segments: string[] }>;
}) {
  const { segments } = await params;
  return <RaceApp initialPath={"/" + segments.join("/")} />;
}
