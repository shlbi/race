/* Describe partner endpoints, parameters, authentication and responses in OpenAPI. */
export const contract = {
  openapi: "3.1.0",
  info: {
    title: "WorldEndurance partner API",
    version: "1.0.0",
    description:
      "Published records within a partner entitlement. Sandbox tokens return fictional test events. An owner-private host also requires site access.",
  },
  servers: [{ url: "/api/partner/v1" }],
  security: [{ partnerKey: [] }],
  components: {
    securitySchemes: { partnerKey: { type: "http", scheme: "bearer" } },
    schemas: {
      Event: {
        type: "object",
        required: ["id", "title", "date", "country", "source"],
        properties: Object.fromEntries(
          [
            "id",
            "title",
            "date",
            "endDate",
            "city",
            "country",
            "sport",
            "status",
            "source",
            "checkedAt",
            "url",
            "distances",
          ].map(/* Describe a public string field in the OpenAPI event schema. */ (k) => [k, { type: "string" }]),
        ),
      },
    },
  },
  paths: {},
};
const eventRef = { $ref: "#/components/schemas/Event" };
const regular = {
  type: "object",
  properties: {
    data: { type: "array", items: eventRef },
    meta: { type: "object" },
  },
};
for (const [path, description] of [
  ["/events", "Search scoped records"],
  ["/events/{id}", "Get one scoped event"],
  ["/events/export", "Export up to 5000 authorized records"],
]) {
  const parameters = path.includes("{id}")
    ? [{ name: "id", in: "path", required: true, schema: { type: "string" } }]
    : [
        "q",
        "keyword",
        "country",
        "event_type",
        "start_date",
        "end_date",
        "registration_status",
        "updated_since",
        "min_lat",
        "max_lat",
        "min_lng",
        "max_lng",
        ...(path.endsWith("export") ? ["format"] : ["page", "per_page"]),
      ].map(/* Describe a query parameter and distinguish pagination numbers from text. */ (name) => ({
        name,
        in: "query",
        schema: {
          type: ["page", "per_page"].includes(name) ? "integer" : "string",
        },
      }));
  contract.paths[path] = {
    get: {
      summary: description,
      parameters,
      responses: {
        200: {
          description: "Scoped response",
          headers: {
            "X-Request-Id": { schema: { type: "string" } },
            "X-RateLimit-Remaining": { schema: { type: "integer" } },
          },
          content: {
            "application/json": {
              schema: path.includes("{id}")
                ? { type: "object", properties: { data: eventRef } }
                : regular,
            },
            ...(path.endsWith("export")
              ? { "text/csv": { schema: { type: "string" } } }
              : {}),
          },
        },
        401: { description: "Missing or invalid API key" },
        403: { description: "Scope does not permit this operation" },
        404: { description: "Unknown or unauthorized record" },
        429: { description: "Daily request quota reached" },
      },
    },
  };
}
