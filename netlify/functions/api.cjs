let cachedHandler = null;

exports.handler = async (event, context) => {
  if (!cachedHandler) {
    const [{ default: serverless }, { createApp }] = await Promise.all([
      import("serverless-http"),
      import("../../server/index.js")
    ]);
    cachedHandler = serverless(createApp());
  }
  return cachedHandler(event, context);
};
