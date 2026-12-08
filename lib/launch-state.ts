// Decides what a homepage section shows: skeletons while its query loads,
// real items once there are enough of them, and its launch version (a
// designed panel, never placeholder items) until then. A failed query also
// gets the launch version so the homepage never looks broken.
export type SectionState = "loading" | "ready" | "launch";

export function sectionState(
  q: { isLoading: boolean; isError: boolean; data?: readonly unknown[] | null },
  min: number,
): SectionState {
  if (q.isLoading) return "loading";
  if (q.isError || (q.data?.length ?? 0) < min) return "launch";
  return "ready";
}
