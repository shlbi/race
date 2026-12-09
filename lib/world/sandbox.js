/* Provide fictional race fixtures for partner API demonstrations. */
export const sandboxRows = [
  {
    id: "sample-park-10k",
    title: "Sample Park 10K",
    city: "Charlotte",
    country: "US",
    date: "2027-05-08",
    sport: "Road",
    distances: "10K",
    status: "open",
  },
  {
    id: "sample-ridge-trail",
    title: "Sample Ridge Trail",
    city: "Asheville",
    country: "US",
    date: "2027-06-12",
    sport: "Trail",
    distances: "15K",
    status: "waitlist",
  },
  {
    id: "sample-city-half",
    title: "Sample City Half",
    city: "London",
    country: "GB",
    date: "2027-09-19",
    sport: "Road",
    distances: "Half marathon",
    status: "unknown",
  },
].map(/* Label each example explicitly as fictional partner-sandbox data. */ (r) => ({
  ...r,
  source: "Fictional sandbox example",
  checkedAt: "2026-12-09T00:00:00Z",
  sandbox: true,
}));
