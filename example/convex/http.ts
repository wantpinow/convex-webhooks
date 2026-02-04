import { httpRouter } from "convex/server";

const http = httpRouter();

// Register HTTP routes for the component here if needed
// Example:
// http.route({
//   path: "/api/hello",
//   method: "GET",
//   handler: httpAction(async (ctx, request) => {
//     return new Response("Hello!", { status: 200 });
//   }),
// });

export default http;
