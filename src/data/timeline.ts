/**
 * How the scroll of the journey is shared out. The page uses it to size the track and to place the
 * #paso-n anchors; the animation uses it to know which stage it is in.
 */

/**
 * Scroll given to each stage. Selection is longer because the crane makes nine trips, and proof of
 * work because the first tries have to be readable.
 */
export const PACE = [1.4, 1, 1.9, 1.5, 1.3, 1.6];
/** The whole journey, in beats: one beat is one unit of PACE. */
export const BEATS = PACE.reduce((a, b) => a + b, 0);
/** The cover, which comes before beat 0. */
export const COVER_BEATS = 0.7;

/** Length of the track in vh, without the cover. It grows with PACE: about 143vh per unit, plus the last screen. */
export const TRACK_VH = 1348;

/** The moment of each stage that a link to it shows. */
const FOCUS = [0.68, 0.7, 0.45, 0.45, 0.45, 0.45];

/** Beat -> stage value: -1..0 is the cover, 0..6 the stages. */
export const stageOf = (beat: number): number => {
	if (beat <= 0) return beat / COVER_BEATS;
	let left = beat;
	for (let i = 0; i < PACE.length; i++) {
		if (left <= PACE[i]) return i + left / PACE[i];
		left -= PACE[i];
	}
	return PACE.length;
};

/** Where the link to stage `i` lands, in vh from the end of the cover. */
export const anchorVh = (i: number): number => ((PACE.slice(0, i).reduce((a, b) => a + b, 0) + FOCUS[i] * PACE[i]) / BEATS) * (TRACK_VH - 100);
