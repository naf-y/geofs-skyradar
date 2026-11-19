import { z } from "zod";

export const geoIdentitySchema = z.object({
  geofsId: z.string().trim().regex(/^[1-9][0-9]{0,11}$/, "Enter a valid GeoFS ID"),
  callsign: z.string().trim().min(1).max(24).transform((s) => s.toUpperCase()),
});
export const geoIdSchema = geoIdentitySchema.pick({ geofsId: true });
export const radarTokenSchema = z.string().regex(/^[a-f0-9]{48}$/);

// Reads ONLY public identity fields, never email, cookies or GeoFS session data.
export const identityReaderScript = `(function(){var g=window.geofs;if(!g||!g.userRecord||!g.userRecord.id){alert('Sign in to GeoFS first');return;}var cs=g.userRecord.callsign||g.userRecord.callSign||document.querySelector('a.geofs-callsign')?.childNodes[0]?.textContent?.trim();if(!cs){alert('Set your callsign in GeoFS first');return;}prompt('Copy your public GeoFS identity',JSON.stringify({geofsId:String(g.userRecord.id),callsign:cs}));})();`;