import { createApp } from "./app.js";

const port = Number(process.env.PORT || 8000);
createApp().listen(port, () => {
  console.log(`Hekta SOAP: http://localhost:${port}/soap (WSDL: http://localhost:${port}/soap?wsdl)`);
});
