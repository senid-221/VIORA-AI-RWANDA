import serverless from "serverless-http";
import { createApp } from "../server/app.ts";

let handlerPromise: Promise<ReturnType<typeof serverless>> | undefined;

export default async function handler(req: any, res: any) {
  handlerPromise ??= createApp().then((app) => serverless(app));
  const run = await handlerPromise;
  return run(req, res);
}
