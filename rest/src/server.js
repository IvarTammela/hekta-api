import { createApp } from "./app.js";

const port = Number(process.env.PORT || 3000);
createApp().listen(port, () => {
  console.log(`Hekta REST API: http://localhost:${port}/api/v1 (OpenAPI: /api/v1/openapi.yaml)`);
});
