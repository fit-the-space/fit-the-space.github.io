/* ---------- Vermittler für das Sprachmodell: Einstieg für Cloudflare ----------
   Die Logik steht in kern.js. Hier kommen dazu:
   - der Katalog der App (js/katalog/katalog.js, als Text eingebunden – dieselbe Datei wie in der App, siehe wrangler.toml),
   - der Wächter als Durable Object: zählt Anfragen pro Minute und Tag und merkt sich, welcher Anbieter gerade
     übersprungen wird. Ein einziges Objekt für alle Anfragen, damit die Zahlen überall gleich sind. */
import { DurableObject } from "cloudflare:workers";
import katalogText from "../js/katalog/katalog.js";
import { erstelleVermittler, WaechterLogik } from "./kern.js";

export class Waechter extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.logik = new WaechterLogik(ctx.storage); }
  zulassen(adresse, lim, art) { return this.logik.zulassen(adresse, lim, art); }
  sperren(id, bis) { return this.logik.sperren(id, bis); }
  gesperrt() { return this.logik.gesperrt(); }
}

export default erstelleVermittler({
  katalogText,
  waechter: env => env.WAECHTER ? env.WAECHTER.get(env.WAECHTER.idFromName("global")) : null
});
