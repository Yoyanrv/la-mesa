/* La página mínima que esperan los módulos al cargarse */
document.body.innerHTML =
  '<div id="sky"><div id="lnd"></div></div><div id="fxl"></div><main id="app"></main>';
globalThis.fetch = async () => new Response("null");
