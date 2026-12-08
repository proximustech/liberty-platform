import Router from "koa-router";
import { koaSwagger } from "koa2-swagger-ui";
import * as path from "path";
const yamljs = require("yamljs");

const spec = yamljs.load(path.join(__dirname, "../openapi.yaml"));

let getRouter = (viewVars: any) => {
  viewVars = {};

  const router = new Router({ prefix: "/api" });
  router.get(
    "/docs",
    koaSwagger({ routePrefix: false, swaggerOptions: { spec } }),
  );
  router.get("/status", async (ctx) => {
    try {
      ctx.body = {
        status: "success",
      };
    } catch (error) {
      console.error(error);
    }
  });

  return router;
};

export default getRouter;
